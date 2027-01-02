\set ON_ERROR_STOP on
\prompt -s 'Phone number of an active, consented account: ' bootstrap_phone

SELECT id AS bootstrap_user_id
FROM gg.users
WHERE phone = :'bootstrap_phone'
  AND status = 'active'
  AND consented_at IS NOT NULL
\gset

\if :{?bootstrap_user_id}
INSERT INTO gg.admin_permission_grants (user_id, permission_key, granted_by)
VALUES (:'bootstrap_user_id'::bigint, 'admin.permissions.manage', :'bootstrap_user_id'::bigint)
ON CONFLICT (user_id, permission_key) WHERE revoked_at IS NULL DO NOTHING;
\else
\echo 'No active, consented account matched that phone number.'
\quit 3
\endif

\unset bootstrap_phone
\unset bootstrap_user_id
