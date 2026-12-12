/** تایپ‌های مشترک روت‌های پنل — جدا از admin-auth تا import چرخه‌ای نشود */

import type { Env } from "../lib/types";
import type { AdminRole, SessionInfo } from "../lib/admin/session";

export type { AdminRole };

export type AdminContext = {
  Bindings: Env;
  Variables: { admin: SessionInfo };
};
