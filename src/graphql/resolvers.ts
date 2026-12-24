import { Resolvers } from '../types/generatedTypes'
import { getAnalytics, getSiteBreakdown } from '../services/analytics'
import { getMarketSeries, getYieldCurve } from '../services/marketData'
import { checkAdminPassword, getAdminCredentials, requireAdmin, signAdminToken } from './auth'
import { validateRoomPlanData } from './validation'

/** The planner keeps a single plan, under this key. */
const ROOM_PLAN_KEY = 'default'

const toRoomPlan = ({ data, updatedAt }: { data: string; updatedAt: Date }) => ({
  data,
  updatedAt: updatedAt.toISOString()
})

const resolvers: Resolvers = {
  Query: {
    marketSeries: (_parent, args, context) => getMarketSeries(context.prisma, args),
    yieldCurve: (_parent, args, context) => getYieldCurve(context.prisma, args.date),
    roomPlan: async (_parent, _args, context) => {
      requireAdmin(context)

      const roomPlan = await context.prisma.roomPlan.findUnique({ where: { key: ROOM_PLAN_KEY } })

      return roomPlan && toRoomPlan(roomPlan)
    },
    analytics: (_parent, args, context) => {
      requireAdmin(context)

      return getAnalytics(args.days, args.timeZone)
    },
    siteBreakdown: (_parent, args, context) => {
      requireAdmin(context)

      return getSiteBreakdown(args.id, args.days, args.timeZone)
    }
  },
  Mutation: {
    login: async (_parent, args) => {
      const credentials = getAdminCredentials()
      const isValid = await checkAdminPassword(args.username, args.password)

      if (!credentials || !isValid) {
        return {
          code: 401,
          success: false,
          message: 'Invalid credentials',
          token: null
        }
      }

      return {
        code: 200,
        success: true,
        message: 'Success',
        token: signAdminToken(credentials.username, credentials.jwtSecret)
      }
    },
    saveRoomPlan: async (_parent, args, context) => {
      requireAdmin(context)

      const validationError = validateRoomPlanData(args.data)

      if (validationError) {
        return {
          code: 400,
          success: false,
          message: validationError
        }
      }

      return context.prisma.roomPlan.upsert({
        where: { key: ROOM_PLAN_KEY },
        update: { data: args.data },
        create: {
          key: ROOM_PLAN_KEY,
          data: args.data
        }
      })
        .then(res => ({
          code: 200,
          success: true,
          message: 'Success',
          roomPlan: toRoomPlan(res)
        }))
        .catch(error => ({
          code: 500,
          success: false,
          message: error.message ?? 'Error'
        }))
    }
  },
  MarketSeries: {
    latest: parent => parent.recent[parent.recent.length - 1] ?? null,
    previous: parent => parent.recent[parent.recent.length - 2] ?? null
  }
}

export default resolvers