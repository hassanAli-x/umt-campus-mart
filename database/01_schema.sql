-- 01_schema.sql
-- Custom schemas, extensions, and custom ENUM types.

create schema if not exists audit;
create schema if not exists analytics;

create extension if not exists pgcrypto;

do $$
begin
  create type audit.action_type as enum (
    'LISTING_CREATED',
    'LISTING_APPROVED',
    'LISTING_REJECTED',
    'LISTING_MARKED_SOLD',
    'LISTING_RELISTED',
    'LISTING_REPORTED'
  );
exception
  when duplicate_object then null;
end $$;
