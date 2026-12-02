CREATE OR REPLACE FUNCTION public.start_certification_exam(p_sector public.exam_sector)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
 v_user uuid := auth.uid();
 v_ids jsonb;
 v_session public.cert_sessions;
 v_questions jsonb;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
 -- Free certification period: payment check intentionally disabled.
 SELECT jsonb_agg(id ORDER BY random()) INTO v_ids FROM (
   SELECT id, category, row_number() OVER (PARTITION BY category ORDER BY random()) AS position
   FROM public.cert_questions WHERE sector = p_sector AND COALESCE(question_type, 'mcq') <> 'written'
 ) q WHERE position <= CASE WHEN category IN ('mindset','applied_thinking') THEN 4 ELSE 3 END;
 IF v_ids IS NULL THEN RAISE EXCEPTION 'No questions available for this sector'; END IF;
 INSERT INTO public.cert_sessions(user_id, sector, selected_questions, status)
 VALUES(v_user, p_sector, v_ids, 'in_progress') RETURNING * INTO v_session;
 SELECT jsonb_agg(to_jsonb(q) ORDER BY selected.ordinality) INTO v_questions
 FROM jsonb_array_elements_text(v_ids) WITH ORDINALITY selected(id, ordinality)
 JOIN public.cert_questions q ON q.id::text = selected.id;
 RETURN jsonb_build_object('session_id', v_session.id, 'questions', v_questions);
END;
$$;
REVOKE ALL ON FUNCTION public.start_certification_exam(public.exam_sector) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_certification_exam(public.exam_sector) TO authenticated, service_role;