\set ON_ERROR_STOP on
\prompt -s 'Password for the gg_api database login: ' api_password

SELECT format('CREATE ROLE gg_api LOGIN INHERIT PASSWORD %L', :'api_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gg_api')
\gexec

ALTER ROLE gg_api WITH LOGIN INHERIT PASSWORD :'api_password';
GRANT gg_app TO gg_api;

\unset api_password
