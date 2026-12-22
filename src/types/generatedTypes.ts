import { GraphQLResolveInfo } from 'graphql';
import { MarketSeriesResult } from '../services/marketData';
import { Context } from '../graphql/context';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: string;
  String: string;
  Boolean: boolean;
  Int: number;
  Float: number;
};

export type AuthResponse = {
  __typename?: 'AuthResponse';
  code: Scalars['Int'];
  message: Scalars['String'];
  success: Scalars['Boolean'];
  token?: Maybe<Scalars['String']>;
};

export type MarketObservation = {
  __typename?: 'MarketObservation';
  date: Scalars['String'];
  value: Scalars['Float'];
};

export type MarketSeries = {
  __typename?: 'MarketSeries';
  category: Scalars['String'];
  fredId: Scalars['String'];
  label: Scalars['String'];
  lastFetchedAt?: Maybe<Scalars['String']>;
  /**
   * The most recent observation for the series overall. Unaffected by `from`/`to`,
   * so a windowed chart query still reports the current value.
   */
  latest?: Maybe<MarketObservation>;
  /** Observations for the series, narrowed by the `from`/`to` query arguments. */
  observations: Array<MarketObservation>;
  /** The observation before `latest`, for computing the change. Unaffected by `from`/`to`. */
  previous?: Maybe<MarketObservation>;
  unit: Scalars['String'];
};

export type Mutation = {
  __typename?: 'Mutation';
  login: AuthResponse;
  /** Replaces the saved room plan. `data` must be a JSON object with `furniture` and `rooms` arrays. */
  saveRoomPlan: SaveRoomPlanResponse;
};


export type MutationLoginArgs = {
  password: Scalars['String'];
  username: Scalars['String'];
};


export type MutationSaveRoomPlanArgs = {
  data: Scalars['String'];
};

export type Query = {
  __typename?: 'Query';
  marketSeries: Array<MarketSeries>;
  /** The saved room plan, or null before one is saved. Admin only. */
  roomPlan?: Maybe<RoomPlan>;
  yieldCurve: YieldCurve;
};


export type QueryMarketSeriesArgs = {
  category?: InputMaybe<Scalars['String']>;
  from?: InputMaybe<Scalars['String']>;
  ids?: InputMaybe<Array<Scalars['String']>>;
  to?: InputMaybe<Scalars['String']>;
};


export type QueryYieldCurveArgs = {
  date?: InputMaybe<Scalars['String']>;
};

/** A room planner plan. `data` is the plan as JSON text. */
export type RoomPlan = {
  __typename?: 'RoomPlan';
  data: Scalars['String'];
  updatedAt: Scalars['String'];
};

export type SaveRoomPlanResponse = {
  __typename?: 'SaveRoomPlanResponse';
  code: Scalars['Int'];
  message: Scalars['String'];
  roomPlan?: Maybe<RoomPlan>;
  success: Scalars['Boolean'];
};

export type YieldCurve = {
  __typename?: 'YieldCurve';
  comparisons: Array<YieldCurveComparison>;
  date: Scalars['String'];
  points: Array<YieldCurvePoint>;
};

export type YieldCurveComparison = {
  __typename?: 'YieldCurveComparison';
  date: Scalars['String'];
  key: Scalars['String'];
  label: Scalars['String'];
  points: Array<YieldCurvePoint>;
};

export type YieldCurvePoint = {
  __typename?: 'YieldCurvePoint';
  fredId: Scalars['String'];
  label: Scalars['String'];
  months: Scalars['Int'];
  value?: Maybe<Scalars['Float']>;
};

export type WithIndex<TObject> = TObject & Record<string, any>;
export type ResolversObject<TObject> = WithIndex<TObject>;

export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = {}, TContext = {}, TArgs = {}> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = {}, TContext = {}, TArgs = {}> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = {}, TContext = {}> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = {}, TContext = {}> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = {}, TParent = {}, TContext = {}, TArgs = {}> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = ResolversObject<{
  AuthResponse: ResolverTypeWrapper<AuthResponse>;
  Boolean: ResolverTypeWrapper<Scalars['Boolean']>;
  Float: ResolverTypeWrapper<Scalars['Float']>;
  Int: ResolverTypeWrapper<Scalars['Int']>;
  MarketObservation: ResolverTypeWrapper<MarketObservation>;
  MarketSeries: ResolverTypeWrapper<MarketSeriesResult>;
  Mutation: ResolverTypeWrapper<{}>;
  Query: ResolverTypeWrapper<{}>;
  RoomPlan: ResolverTypeWrapper<RoomPlan>;
  SaveRoomPlanResponse: ResolverTypeWrapper<SaveRoomPlanResponse>;
  String: ResolverTypeWrapper<Scalars['String']>;
  YieldCurve: ResolverTypeWrapper<YieldCurve>;
  YieldCurveComparison: ResolverTypeWrapper<YieldCurveComparison>;
  YieldCurvePoint: ResolverTypeWrapper<YieldCurvePoint>;
}>;

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = ResolversObject<{
  AuthResponse: AuthResponse;
  Boolean: Scalars['Boolean'];
  Float: Scalars['Float'];
  Int: Scalars['Int'];
  MarketObservation: MarketObservation;
  MarketSeries: MarketSeriesResult;
  Mutation: {};
  Query: {};
  RoomPlan: RoomPlan;
  SaveRoomPlanResponse: SaveRoomPlanResponse;
  String: Scalars['String'];
  YieldCurve: YieldCurve;
  YieldCurveComparison: YieldCurveComparison;
  YieldCurvePoint: YieldCurvePoint;
}>;

export type AuthResponseResolvers<ContextType = Context, ParentType extends ResolversParentTypes['AuthResponse'] = ResolversParentTypes['AuthResponse']> = ResolversObject<{
  code?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  message?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  success?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  token?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type MarketObservationResolvers<ContextType = Context, ParentType extends ResolversParentTypes['MarketObservation'] = ResolversParentTypes['MarketObservation']> = ResolversObject<{
  date?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  value?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type MarketSeriesResolvers<ContextType = Context, ParentType extends ResolversParentTypes['MarketSeries'] = ResolversParentTypes['MarketSeries']> = ResolversObject<{
  category?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fredId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  lastFetchedAt?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  latest?: Resolver<Maybe<ResolversTypes['MarketObservation']>, ParentType, ContextType>;
  observations?: Resolver<Array<ResolversTypes['MarketObservation']>, ParentType, ContextType>;
  previous?: Resolver<Maybe<ResolversTypes['MarketObservation']>, ParentType, ContextType>;
  unit?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type MutationResolvers<ContextType = Context, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = ResolversObject<{
  login?: Resolver<ResolversTypes['AuthResponse'], ParentType, ContextType, RequireFields<MutationLoginArgs, 'password' | 'username'>>;
  saveRoomPlan?: Resolver<ResolversTypes['SaveRoomPlanResponse'], ParentType, ContextType, RequireFields<MutationSaveRoomPlanArgs, 'data'>>;
}>;

export type QueryResolvers<ContextType = Context, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = ResolversObject<{
  marketSeries?: Resolver<Array<ResolversTypes['MarketSeries']>, ParentType, ContextType, Partial<QueryMarketSeriesArgs>>;
  roomPlan?: Resolver<Maybe<ResolversTypes['RoomPlan']>, ParentType, ContextType>;
  yieldCurve?: Resolver<ResolversTypes['YieldCurve'], ParentType, ContextType, Partial<QueryYieldCurveArgs>>;
}>;

export type RoomPlanResolvers<ContextType = Context, ParentType extends ResolversParentTypes['RoomPlan'] = ResolversParentTypes['RoomPlan']> = ResolversObject<{
  data?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedAt?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type SaveRoomPlanResponseResolvers<ContextType = Context, ParentType extends ResolversParentTypes['SaveRoomPlanResponse'] = ResolversParentTypes['SaveRoomPlanResponse']> = ResolversObject<{
  code?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  message?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  roomPlan?: Resolver<Maybe<ResolversTypes['RoomPlan']>, ParentType, ContextType>;
  success?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type YieldCurveResolvers<ContextType = Context, ParentType extends ResolversParentTypes['YieldCurve'] = ResolversParentTypes['YieldCurve']> = ResolversObject<{
  comparisons?: Resolver<Array<ResolversTypes['YieldCurveComparison']>, ParentType, ContextType>;
  date?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  points?: Resolver<Array<ResolversTypes['YieldCurvePoint']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type YieldCurveComparisonResolvers<ContextType = Context, ParentType extends ResolversParentTypes['YieldCurveComparison'] = ResolversParentTypes['YieldCurveComparison']> = ResolversObject<{
  date?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  key?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  points?: Resolver<Array<ResolversTypes['YieldCurvePoint']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type YieldCurvePointResolvers<ContextType = Context, ParentType extends ResolversParentTypes['YieldCurvePoint'] = ResolversParentTypes['YieldCurvePoint']> = ResolversObject<{
  fredId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  months?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  value?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
}>;

export type Resolvers<ContextType = Context> = ResolversObject<{
  AuthResponse?: AuthResponseResolvers<ContextType>;
  MarketObservation?: MarketObservationResolvers<ContextType>;
  MarketSeries?: MarketSeriesResolvers<ContextType>;
  Mutation?: MutationResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
  RoomPlan?: RoomPlanResolvers<ContextType>;
  SaveRoomPlanResponse?: SaveRoomPlanResponseResolvers<ContextType>;
  YieldCurve?: YieldCurveResolvers<ContextType>;
  YieldCurveComparison?: YieldCurveComparisonResolvers<ContextType>;
  YieldCurvePoint?: YieldCurvePointResolvers<ContextType>;
}>;

