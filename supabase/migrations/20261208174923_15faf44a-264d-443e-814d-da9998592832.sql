revoke execute on function public.admin_require() from authenticated;
grant execute on function public.admin_overview_data() to postgres, service_role;
grant execute on function public.admin_dataset_data(text) to postgres, service_role;
grant execute on function public.admin_capture_segment_snapshot() to postgres, service_role;