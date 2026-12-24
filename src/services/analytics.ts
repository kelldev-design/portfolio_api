import { CloudWatchClient, GetMetricDataCommand, MetricDataQuery } from '@aws-sdk/client-cloudwatch'
import {
  CloudWatchLogsClient,
  GetQueryResultsCommand,
  ResultField,
  StartQueryCommand
} from '@aws-sdk/client-cloudwatch-logs'
import { GetAppMonitorCommand, RUMClient, paginateListAppMonitors } from '@aws-sdk/client-rum'

/**
 * Visitor analytics for every site with a CloudWatch RUM app monitor in this account.
 * The sites are looked up, never named here: this repo is public, and which sites the
 * account runs is only for the admin. Adding a monitor adds the site.
 */

export interface AnalyticsPointResult {
  /** An hour (ISO time) for the one day range, otherwise a day (YYYY-MM-DD). */
  at: string;
  pageViews: number;
  sessions: number;
}

export interface SiteAnalyticsResult {
  id: string;
  domain: string;
  pageViews: number;
  sessions: number;
  /** Average page load in milliseconds, or null when no load was recorded. */
  loadTimeMs: number | null;
  points: AnalyticsPointResult[];
}

export interface BreakdownRowResult {
  name: string;
  pageViews: number;
}

export interface SiteBreakdownResult {
  pages: BreakdownRowResult[];
  countries: BreakdownRowResult[];
  browsers: BreakdownRowResult[];
  devices: BreakdownRowResult[];
}

interface Site {
  id: string;
  name: string;
  domain: string;
  /** Where RUM copies its events, when the monitor has that switched on. */
  logGroup?: string;
}

const REGION = 'us-east-1'
const HOUR_MS = 3_600_000
const DAY_HOURS = 24
/** RUM's copied events are kept for 30 days, so a longer range could not be broken down. */
const RANGES = [ 1, 7, 30 ]
const CACHE_MS = 5 * 60_000
const CACHE_MAX_ENTRIES = 100
/** CloudFront gives up on the API after 30 seconds. */
const QUERY_TIMEOUT_MS = 20_000
const QUERY_POLL_MS = 500
const BREAKDOWN_LIMIT = 10
/** The most queries one GetMetricData call takes. */
const METRIC_QUERIES_MAX = 500

const cloudWatch = new CloudWatchClient({ region: REGION })
const logs = new CloudWatchLogsClient({ region: REGION })
const rum = new RUMClient({ region: REGION })

const cache = new Map<string, { expires: number; value: Promise<unknown> }>()

/** Shares one answer between requests for five minutes. A failure is not kept. */
const cached = <T>(key: string, load: () => Promise<T>): Promise<T> => {
  const now = Date.now()
  const hit = cache.get(key)

  if (hit && hit.expires > now) return hit.value as Promise<T>

  if (cache.size >= CACHE_MAX_ENTRIES) cache.clear()

  const value = load()

  cache.set(key, {
    expires: now + CACHE_MS,
    value
  })
  value.catch(() => cache.delete(key))

  return value
}

const requireRange = (days: number): void => {
  if (!RANGES.includes(days)) throw new Error(`days must be one of ${RANGES.join(', ')}`)
}

/** Formats a time as its YYYY-MM-DD date in the viewer's time zone. */
export const dayFormatter = (timeZone: string): (at: Date) => string => {
  try {
    // en-CA writes dates as YYYY-MM-DD
    const format = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })

    return at => format.format(at)
  } catch {
    throw new Error('Unknown time zone')
  }
}

/** The hours a range covers, oldest first, ending with the current one. */
export const hoursInRange = (days: number, timeZone: string, now: Date): Date[] => {
  const dayOf = dayFormatter(timeZone)
  const current = Math.floor(now.getTime() / HOUR_MS) * HOUR_MS

  if (days === 1) {
    return Array.from({ length: DAY_HOURS }, (_, index) => new Date(current - (DAY_HOURS - 1 - index) * HOUR_MS))
  }

  const hours: Date[] = []
  const seen = new Set<string>()

  // Whole calendar days counting back from today, which can be 23 or 25 hours long
  for (let at = current; ; at -= HOUR_MS) {
    const hour = new Date(at)

    seen.add(dayOf(hour))

    if (seen.size > days) return hours.reverse()

    hours.push(hour)
  }
}

const loadSites = (): Promise<Site[]> => cached('sites', async () => {
  const names: string[] = []

  for await (const page of paginateListAppMonitors({ client: rum }, {})) {
    page.AppMonitorSummaries?.forEach(({ Name }) => Name && names.push(Name))
  }

  const sites = await Promise.all(names.map(async (name): Promise<Site> => {
    const { AppMonitor } = await rum.send(new GetAppMonitorCommand({ Name: name }))
    const log = AppMonitor?.DataStorage?.CwLog

    return {
      id: AppMonitor?.Id ?? name,
      name,
      domain: AppMonitor?.DomainList?.[0] ?? AppMonitor?.Domain ?? name,
      logGroup: log?.CwLogEnabled ? log.CwLogGroup : undefined
    }
  }))

  return sites.sort((a, b) => a.domain.localeCompare(b.domain))
})

const METRICS = [
  {
    key: 'views',
    metric: 'PageViewCount',
    stat: 'Sum'
  },
  {
    key: 'sessions',
    metric: 'SessionCount',
    stat: 'Sum'
  },
  {
    key: 'load',
    metric: 'PerformanceNavigationDuration',
    stat: 'Sum'
  },
  {
    key: 'loads',
    metric: 'PerformanceNavigationDuration',
    stat: 'SampleCount'
  }
] as const

type MetricKey = typeof METRICS[number]['key']

/** Hourly values by query id, each keyed by the hour's time. */
const loadMetrics = async (sites: Site[], start: Date, end: Date): Promise<Map<string, Map<number, number>>> => {
  const queries = sites.flatMap((site, index) => METRICS.map(({ key, metric, stat }): MetricDataQuery => ({
    Id: `${key}${index}`,
    MetricStat: {
      Metric: {
        Namespace: 'AWS/RUM',
        MetricName: metric,
        Dimensions: [{
          Name: 'application_name',
          Value: site.name
        }]
      },
      Period: HOUR_MS / 1000,
      Stat: stat
    }
  })))
  const values = new Map<string, Map<number, number>>()

  for (let index = 0; index < queries.length; index += METRIC_QUERIES_MAX) {
    let token: string | undefined

    do {
      const page = await cloudWatch.send(new GetMetricDataCommand({
        MetricDataQueries: queries.slice(index, index + METRIC_QUERIES_MAX),
        StartTime: start,
        EndTime: end,
        NextToken: token
      }))

      page.MetricDataResults?.forEach(result => {
        const byHour = values.get(result.Id ?? '') ?? new Map<number, number>()

        result.Timestamps?.forEach((at, position) => byHour.set(at.getTime(), result.Values?.[position] ?? 0))
        values.set(result.Id ?? '', byHour)
      })
      token = page.NextToken
    } while (token)
  }

  return values
}

export const getAnalytics = (days: number, timeZone: string): Promise<SiteAnalyticsResult[]> => {
  requireRange(days)

  const dayOf = dayFormatter(timeZone)

  return cached(`analytics|${days}|${timeZone}`, async () => {
    const now = new Date()
    const hours = hoursInRange(days, timeZone, now)
    const sites = await loadSites()

    if (!sites.length) return []

    const metrics = await loadMetrics(sites, hours[0], now)

    return sites.map((site, index) => {
      const at = (key: MetricKey, hour: Date): number => metrics.get(`${key}${index}`)?.get(hour.getTime()) ?? 0
      const total = (key: MetricKey): number => hours.reduce((sum, hour) => sum + at(key, hour), 0)
      const points = new Map<string, AnalyticsPointResult>()

      hours.forEach(hour => {
        const label = days === 1 ? hour.toISOString() : dayOf(hour)
        const point = points.get(label) ?? {
          at: label,
          pageViews: 0,
          sessions: 0
        }

        point.pageViews += at('views', hour)
        point.sessions += at('sessions', hour)
        points.set(label, point)
      })

      const loads = total('loads')

      return {
        id: site.id,
        domain: site.domain,
        pageViews: total('views'),
        sessions: total('sessions'),
        loadTimeMs: loads ? total('load') / loads : null,
        points: [ ...points.values() ]
      }
    })
  })
}

const wait = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

/** Counts page views by one field of the events, most first. */
const countBy = async (logGroup: string, field: string, start: Date, end: Date): Promise<BreakdownRowResult[]> => {
  const { queryId } = await logs.send(new StartQueryCommand({
    logGroupName: logGroup,
    startTime: Math.floor(start.getTime() / 1000),
    endTime: Math.floor(end.getTime() / 1000),
    queryString: [
      'filter event_type = "com.amazon.rum.page_view_event"',
      `stats count(*) as views by ${field} as name`,
      'sort views desc',
      `limit ${BREAKDOWN_LIMIT}`
    ].join(' | ')
  }))
  const deadline = Date.now() + QUERY_TIMEOUT_MS
  const read = (row: ResultField[], name: string) => row.find(({ field: key }) => key === name)?.value

  while (Date.now() < deadline) {
    const { status, results } = await logs.send(new GetQueryResultsCommand({ queryId }))

    if (status === 'Complete') {
      return (results ?? []).map(row => ({
        name: read(row, 'name') || 'Unknown',
        pageViews: Number(read(row, 'views') ?? 0)
      }))
    }

    if (status !== 'Running' && status !== 'Scheduled') throw new Error(`Analytics query ended as ${status}`)

    await wait(QUERY_POLL_MS)
  }

  throw new Error('Analytics query took too long')
}

/** What one site's page views were made of, or null when its events are not kept in logs. */
export const getSiteBreakdown = (id: string, days: number, timeZone: string): Promise<SiteBreakdownResult | null> => {
  requireRange(days)
  dayFormatter(timeZone)

  return cached(`breakdown|${id}|${days}|${timeZone}`, async () => {
    const site = (await loadSites()).find(candidate => candidate.id === id)

    if (!site) throw new Error('Unknown site')

    const { logGroup } = site

    if (!logGroup) return null

    const now = new Date()
    const [ start ] = hoursInRange(days, timeZone, now)
    const [ pages, countries, browsers, devices ] = await Promise.all([
      'metadata.pageId',
      'metadata.countryCode',
      'metadata.browserName',
      'metadata.deviceType'
    ].map(field => countBy(logGroup, field, start, now)))

    return {
      pages,
      countries,
      browsers,
      devices
    }
  })
}
