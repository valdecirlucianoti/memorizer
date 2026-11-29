--
-- PostgreSQL database dump
--

\restrict 8XlMtwovkMtIcNoUIfcenbo4iDItuX4yrW1hpUfyNX81jQ1ciHKgP8cot6VWLla

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: fn_atualiza_pontos_usuario(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_atualiza_pontos_usuario() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE users 
    SET pontos = pontos + NEW.points_delta,
        updated_at = NOW()
    WHERE id = NEW.user_id;
    RETURN NEW;
END;
$$;


--
-- Name: fn_update_timestamp(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_update_timestamp() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    id integer NOT NULL,
    user_id integer NOT NULL,
    session_id integer,
    event_type character varying(50) NOT NULL,
    item_id integer,
    points_delta integer DEFAULT 0,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.events_id_seq OWNED BY public.events.id;


--
-- Name: learning_methods; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.learning_methods (
    id integer NOT NULL,
    slug character varying(50) NOT NULL,
    nome character varying(100) NOT NULL,
    description text,
    icon character varying(50),
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: learning_methods_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.learning_methods_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: learning_methods_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.learning_methods_id_seq OWNED BY public.learning_methods.id;


--
-- Name: perfis; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.perfis (
    id integer NOT NULL,
    slug character varying(50) NOT NULL,
    nome character varying(100) NOT NULL,
    ativo boolean DEFAULT true,
    ver_todos_decks boolean DEFAULT false,
    acesso_telas_extras boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: perfis_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.perfis_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: perfis_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.perfis_id_seq OWNED BY public.perfis.id;


--
-- Name: study_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_items (
    id integer NOT NULL,
    user_id integer NOT NULL,
    parent_id integer,
    type character varying(50) NOT NULL,
    title character varying(255),
    content text,
    answer text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    difficulty integer DEFAULT 1,
    next_review timestamp without time zone,
    is_public boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: study_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.study_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: study_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.study_items_id_seq OWNED BY public.study_items.id;


--
-- Name: study_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_sessions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    method_id integer,
    item_id integer,
    started_at timestamp without time zone DEFAULT now(),
    ended_at timestamp without time zone,
    score integer DEFAULT 0,
    total_questions integer DEFAULT 0,
    correct_answers integer DEFAULT 0,
    metadata jsonb DEFAULT '{}'::jsonb
);


--
-- Name: study_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.study_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: study_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.study_sessions_id_seq OWNED BY public.study_sessions.id;


--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_sessions (
    sid character varying NOT NULL,
    sess json NOT NULL,
    expire timestamp(6) without time zone NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name character varying(150) NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    perfil_id integer NOT NULL,
    avatar_color character varying(7) DEFAULT '#5b6cff'::character varying,
    pontos integer DEFAULT 0 NOT NULL,
    expires_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    initials character varying(2),
    daily_goal integer DEFAULT 100
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: events id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events ALTER COLUMN id SET DEFAULT nextval('public.events_id_seq'::regclass);


--
-- Name: learning_methods id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_methods ALTER COLUMN id SET DEFAULT nextval('public.learning_methods_id_seq'::regclass);


--
-- Name: perfis id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.perfis ALTER COLUMN id SET DEFAULT nextval('public.perfis_id_seq'::regclass);


--
-- Name: study_items id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_items ALTER COLUMN id SET DEFAULT nextval('public.study_items_id_seq'::regclass);


--
-- Name: study_sessions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_sessions ALTER COLUMN id SET DEFAULT nextval('public.study_sessions_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: learning_methods learning_methods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_methods
    ADD CONSTRAINT learning_methods_pkey PRIMARY KEY (id);


--
-- Name: learning_methods learning_methods_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_methods
    ADD CONSTRAINT learning_methods_slug_key UNIQUE (slug);


--
-- Name: perfis perfis_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.perfis
    ADD CONSTRAINT perfis_pkey PRIMARY KEY (id);


--
-- Name: perfis perfis_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.perfis
    ADD CONSTRAINT perfis_slug_key UNIQUE (slug);


--
-- Name: user_sessions session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT session_pkey PRIMARY KEY (sid);


--
-- Name: study_items study_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_items
    ADD CONSTRAINT study_items_pkey PRIMARY KEY (id);


--
-- Name: study_sessions study_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_sessions
    ADD CONSTRAINT study_sessions_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: IDX_session_expire; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_session_expire" ON public.user_sessions USING btree (expire);


--
-- Name: idx_events_session; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_session ON public.events USING btree (session_id);


--
-- Name: idx_events_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_type ON public.events USING btree (event_type);


--
-- Name: idx_events_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_user ON public.events USING btree (user_id, created_at DESC);


--
-- Name: idx_study_items_metadata_gin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_items_metadata_gin ON public.study_items USING gin (metadata);


--
-- Name: idx_study_items_next_review; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_items_next_review ON public.study_items USING btree (next_review) WHERE (next_review IS NOT NULL);


--
-- Name: idx_study_items_parent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_items_parent ON public.study_items USING btree (parent_id) WHERE (parent_id IS NOT NULL);


--
-- Name: idx_study_items_public; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_items_public ON public.study_items USING btree (is_public) WHERE (is_public = true);


--
-- Name: idx_study_items_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_items_type ON public.study_items USING btree (type);


--
-- Name: idx_study_items_user_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_items_user_type ON public.study_items USING btree (user_id, type);


--
-- Name: idx_study_sessions_method; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_sessions_method ON public.study_sessions USING btree (method_id);


--
-- Name: idx_study_sessions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_sessions_user ON public.study_sessions USING btree (user_id, started_at DESC);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (lower((email)::text));


--
-- Name: idx_users_pontos; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_pontos ON public.users USING btree (pontos DESC);


--
-- Name: events trg_atualiza_pontos; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_atualiza_pontos AFTER INSERT ON public.events FOR EACH ROW EXECUTE FUNCTION public.fn_atualiza_pontos_usuario();


--
-- Name: study_items trg_study_items_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_study_items_updated BEFORE UPDATE ON public.study_items FOR EACH ROW EXECUTE FUNCTION public.fn_update_timestamp();


--
-- Name: users trg_users_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_users_updated BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.fn_update_timestamp();


--
-- Name: events events_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.study_items(id) ON DELETE SET NULL;


--
-- Name: events events_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.study_sessions(id) ON DELETE SET NULL;


--
-- Name: events events_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: study_items study_items_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_items
    ADD CONSTRAINT study_items_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.study_items(id) ON DELETE CASCADE;


--
-- Name: study_items study_items_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_items
    ADD CONSTRAINT study_items_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: study_sessions study_sessions_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_sessions
    ADD CONSTRAINT study_sessions_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.study_items(id) ON DELETE SET NULL;


--
-- Name: study_sessions study_sessions_method_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_sessions
    ADD CONSTRAINT study_sessions_method_id_fkey FOREIGN KEY (method_id) REFERENCES public.learning_methods(id) ON DELETE SET NULL;


--
-- Name: study_sessions study_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_sessions
    ADD CONSTRAINT study_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 8XlMtwovkMtIcNoUIfcenbo4iDItuX4yrW1hpUfyNX81jQ1ciHKgP8cot6VWLla

