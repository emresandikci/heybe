import type { App } from "./app";
import * as core from "./index";
import "./typegen.fixture";

export async function check(app: App) {
  await app.records("fx_posts").findMany({ where: { views: { gt: 1 } } });
  // @ts-expect-error unknown field
  await app.records("fx_posts").findMany({ where: { nope: 1 } });
  // @ts-expect-error wrong value type
  await app.records("fx_posts").findMany({ where: { views: "x" } });
  // @ts-expect-error unknown operator on a plain string field
  await app.records("fx_posts").findMany({ where: { title: { gtt: "x" } } });
  // @ts-expect-error wrong operator value type on a plain string field
  await app.records("fx_posts").findMany({ where: { title: { eq: 5 } } });
  await app.records("fx_posts").findMany({
    where: { author: { name: { like: "a" } } },
  });
  await app.records("fx_posts").findMany({ where: { author: "id" } });
  await app.records("fx_posts").findMany({
    where: { body: { like: "a" }, location: { lat: { gt: 1 } } },
  });
  await app.records("fx_posts").create({
    body: "<p>a</p>",
    location: { lon: 1, lat: 2 },
  });
  await app.records("fx_posts").create({ author: "id" as string });
  await app.records("fx_posts").findMany({
    expand: { author: true, comments_via_post: { user: true } },
  });
  await app.records("fx_posts").findOne("id", { expand: { author: true } });
  // @ts-expect-error expand of a non-relation field
  await app.records("fx_posts").findMany({ expand: { title: true } });
  // @ts-expect-error expand of a non-relation field
  await app.records("fx_posts").findOne("id", { expand: { views: true } });
  const expanded = await app
    .records("fx_posts")
    .findMany({ expand: { author: true } });
  const authorName: string | undefined =
    expanded.items[0]!.expand?.author?.name;
  const one = await app
    .records("fx_posts")
    .findOne("id", { expand: { author: true } });
  const oneName: string | undefined = one.expand?.author?.name;
  const plain = await app.records("fx_posts").findMany({});
  // @ts-expect-error no expand without an expand argument
  plain.items[0]!.expand;
  return [authorName, oneName];
}

// guards the @heybejs/core keep list: a dropped export fails tsc
export const surface = [
  core.ACTIVITY_LOGGER_ID,
  core.ACTIVITY_LOGGER_PRIORITY,
  core.ApiError,
  core.BODY_LIMIT_ID,
  core.BODY_LIMIT_PRIORITY,
  core.CORS_ID,
  core.CORS_PRIORITY,
  core.Cron,
  core.FieldError,
  core.LOAD_AUTH_TOKEN_ID,
  core.LOAD_AUTH_TOKEN_PRIORITY,
  core.LogLevel,
  core.Migration,
  core.PANIC_RECOVER_ID,
  core.PANIC_RECOVER_PRIORITY,
  core.RATE_LIMIT_ID,
  core.RATE_LIMIT_PRIORITY,
  core.REQUIRE_AUTH_ID,
  core.REQUIRE_GUEST_ONLY_ID,
  core.REQUIRE_SAME_COLLECTION_CONTEXT_AUTH_ID,
  core.REQUIRE_SUPERUSER_AUTH_ID,
  core.REQUIRE_SUPERUSER_OR_OWNER_AUTH_ID,
  core.RecordHooks,
  core.Route,
  core.SECURITY_HEADERS_ID,
  core.SECURITY_HEADERS_PRIORITY,
  core.SKIP_SUCCESS_ACTIVITY_LOG_ID,
  core.SUPERUSER_IPS_WHITELIST_ID,
  core.SUPERUSER_IPS_WHITELIST_PRIORITY,
  core.addFieldAt,
  core.bodyLimit,
  core.createApp,
  core.importCollections,
  core.mergeCollection,
  core.migrate,
  core.newCollection,
  core.removeFieldById,
  core.requireAuth,
  core.requireGuestOnly,
  core.requireSameCollectionContextAuth,
  core.requireSuperuserAuth,
  core.requireSuperuserOrOwnerAuth,
  core.skipSuccessActivityLog,
];
export type SurfaceTypes = [
  core.App,
  core.AppOptions,
  core.AuthState,
  core.BackupEvent,
  core.BatchRequestEvent,
  core.BindOptions,
  core.BootstrapEvent,
  core.Client,
  core.Collection,
  core.CollectionErrorEvent,
  core.CollectionEvent,
  core.CollectionRequestEvent,
  core.CollectionTag,
  core.CollectionType,
  core.CollectionsImportRequestEvent,
  core.CollectionsListRequestEvent,
  core.CommandHandler,
  core.CronJob,
  core.Db,
  core.Field,
  core.FieldType,
  core.FileDownloadRequestEvent,
  core.FileTokenRequestEvent,
  core.HookEvent,
  core.HookEvents,
  core.HookHandler<never>,
  core.HookName,
  core.InternalRequest,
  core.Logger,
  core.MailMessage,
  core.Mailer,
  core.MailerEvent,
  core.MailerRecordEvent,
  core.Message,
  core.Middleware,
  core.MiddlewareLike,
  core.MigrationDef,
  core.Model,
  core.ModelErrorEvent,
  core.ModelEvent,
  core.RealtimeConnectRequestEvent,
  core.RealtimeMessageEvent,
  core.RealtimeSubscribeRequestEvent,
  core.RecordAuthRefreshRequestEvent,
  core.RecordAuthRequestEvent,
  core.RecordAuthWithOAuth2RequestEvent,
  core.RecordAuthWithOTPRequestEvent,
  core.RecordAuthWithPasswordRequestEvent,
  core.RecordConfirmEmailChangeRequestEvent,
  core.RecordConfirmPasswordResetRequestEvent,
  core.RecordConfirmVerificationRequestEvent,
  core.RecordCreateOTPRequestEvent,
  core.RecordEnrichEvent,
  core.RecordErrorEvent,
  core.RecordEvent,
  core.RecordModel,
  core.RecordRequestEmailChangeRequestEvent,
  core.RecordRequestEvent,
  core.RecordRequestPasswordResetRequestEvent,
  core.RecordRequestVerificationRequestEvent,
  core.RecordService<never>,
  core.RecordsListRequestEvent,
  core.RequestEvent,
  core.RequestHookEvent,
  core.RouteAction,
  core.RouteHandle,
  core.Router,
  core.RouterGroup,
  core.ServeEvent,
  core.SettingsListRequestEvent,
  core.SettingsReloadEvent,
  core.SettingsUpdateRequestEvent,
  core.SubscriptionOptions,
  core.TerminateEvent,
  core.Timers,
  core.UIExtension,
];
