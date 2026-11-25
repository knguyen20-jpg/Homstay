--
-- PostgreSQL database dump
--

\restrict 21N1MPXGeJ0sjL09ixDt1Od6q7dAtiJmdZlg1pzYTAX8Cl01OygvXBdMeiTSp2R

-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.7

-- Started on 2026-11-25 19:35:07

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
-- TOC entry 2 (class 3079 OID 20104)
-- Name: btree_gist; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;


--
-- TOC entry 5494 (class 0 OID 0)
-- Dependencies: 2
-- Name: EXTENSION btree_gist; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION btree_gist IS 'support for indexing common datatypes in GiST';


--
-- TOC entry 369 (class 1255 OID 21104)
-- Name: check_room_availability(integer, date, date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.check_room_availability(p_room_id integer, p_check_in date, p_check_out date) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF p_check_out <= p_check_in THEN
        RAISE EXCEPTION 'check_out phải sau check_in';
    END IF;

    RETURN NOT EXISTS (
        SELECT 1 FROM booking_details
         WHERE room_id = p_room_id
           AND status IN ('pending','confirmed','checked_in')
           AND stay_period && daterange(p_check_in, p_check_out, '[)')
    );
END;
$$;


ALTER FUNCTION public.check_room_availability(p_room_id integer, p_check_in date, p_check_out date) OWNER TO postgres;

--
-- TOC entry 314 (class 1255 OID 21098)
-- Name: fn_refresh_bd_period(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_refresh_bd_period() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.check_in <> OLD.check_in OR NEW.check_out <> OLD.check_out THEN
        UPDATE booking_details
           SET stay_period = daterange(NEW.check_in, NEW.check_out, '[)')
         WHERE booking_id = NEW.booking_id;
    END IF;
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.fn_refresh_bd_period() OWNER TO postgres;

--
-- TOC entry 318 (class 1255 OID 21094)
-- Name: fn_set_bd_period(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_set_bd_period() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE v_in DATE; v_out DATE; v_status VARCHAR(15);
BEGIN
    SELECT check_in, check_out, status
      INTO v_in, v_out, v_status
      FROM bookings WHERE booking_id = NEW.booking_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Booking % không tồn tại', NEW.booking_id;
    END IF;

    NEW.stay_period := daterange(v_in, v_out, '[)');
    IF NEW.status IS NULL OR NEW.status = 'pending' THEN
        NEW.status := v_status;
    END IF;
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.fn_set_bd_period() OWNER TO postgres;

--
-- TOC entry 393 (class 1255 OID 21096)
-- Name: fn_sync_bd_status(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_sync_bd_status() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE booking_details
       SET status = NEW.status
     WHERE booking_id = NEW.booking_id;
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.fn_sync_bd_status() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 231 (class 1259 OID 20933)
-- Name: amenities; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.amenities (
    amenity_id integer NOT NULL,
    name character varying(80) NOT NULL
);


ALTER TABLE public.amenities OWNER TO postgres;

--
-- TOC entry 230 (class 1259 OID 20932)
-- Name: amenities_amenity_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.amenities_amenity_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.amenities_amenity_id_seq OWNER TO postgres;

--
-- TOC entry 5495 (class 0 OID 0)
-- Dependencies: 230
-- Name: amenities_amenity_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.amenities_amenity_id_seq OWNED BY public.amenities.amenity_id;


--
-- TOC entry 236 (class 1259 OID 20999)
-- Name: booking_details; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.booking_details (
    detail_id integer NOT NULL,
    booking_id integer NOT NULL,
    room_id integer NOT NULL,
    price_at_book numeric(12,2) NOT NULL,
    stay_period daterange NOT NULL,
    status character varying(15) DEFAULT 'pending'::character varying NOT NULL,
    CONSTRAINT booking_details_price_at_book_check CHECK ((price_at_book > (0)::numeric)),
    CONSTRAINT booking_details_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'confirmed'::character varying, 'checked_in'::character varying, 'completed'::character varying, 'cancelled'::character varying])::text[])))
);


ALTER TABLE public.booking_details OWNER TO postgres;

--
-- TOC entry 235 (class 1259 OID 20998)
-- Name: booking_details_detail_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.booking_details_detail_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.booking_details_detail_id_seq OWNER TO postgres;

--
-- TOC entry 5496 (class 0 OID 0)
-- Dependencies: 235
-- Name: booking_details_detail_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.booking_details_detail_id_seq OWNED BY public.booking_details.detail_id;


--
-- TOC entry 234 (class 1259 OID 20961)
-- Name: bookings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bookings (
    booking_id integer NOT NULL,
    customer_id integer NOT NULL,
    homestay_id integer NOT NULL,
    promotion_id integer,
    check_in date NOT NULL,
    check_out date NOT NULL,
    total_price numeric(12,2) DEFAULT 0 NOT NULL,
    status character varying(15) DEFAULT 'pending'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT bookings_check CHECK ((check_out > check_in)),
    CONSTRAINT bookings_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'confirmed'::character varying, 'checked_in'::character varying, 'completed'::character varying, 'cancelled'::character varying])::text[]))),
    CONSTRAINT bookings_total_price_check CHECK ((total_price >= (0)::numeric))
);


ALTER TABLE public.bookings OWNER TO postgres;

--
-- TOC entry 233 (class 1259 OID 20960)
-- Name: bookings_booking_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.bookings_booking_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.bookings_booking_id_seq OWNER TO postgres;

--
-- TOC entry 5497 (class 0 OID 0)
-- Dependencies: 233
-- Name: bookings_booking_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.bookings_booking_id_seq OWNED BY public.bookings.booking_id;


--
-- TOC entry 225 (class 1259 OID 20869)
-- Name: homestays; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.homestays (
    homestay_id integer NOT NULL,
    owner_id integer NOT NULL,
    name character varying(150) NOT NULL,
    address character varying(255) NOT NULL,
    city character varying(100) NOT NULL,
    district character varying(100),
    description text,
    status character varying(15) DEFAULT 'active'::character varying NOT NULL,
    CONSTRAINT homestays_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'inactive'::character varying])::text[])))
);


ALTER TABLE public.homestays OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 20868)
-- Name: homestays_homestay_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.homestays_homestay_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.homestays_homestay_id_seq OWNER TO postgres;

--
-- TOC entry 5498 (class 0 OID 0)
-- Dependencies: 224
-- Name: homestays_homestay_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.homestays_homestay_id_seq OWNED BY public.homestays.homestay_id;


--
-- TOC entry 238 (class 1259 OID 21030)
-- Name: payments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.payments (
    payment_id integer NOT NULL,
    booking_id integer NOT NULL,
    amount numeric(12,2) NOT NULL,
    method character varying(15) NOT NULL,
    status character varying(15) DEFAULT 'pending'::character varying NOT NULL,
    paid_at timestamp without time zone,
    CONSTRAINT payments_amount_check CHECK ((amount > (0)::numeric)),
    CONSTRAINT payments_method_check CHECK (((method)::text = ANY ((ARRAY['cash'::character varying, 'bank_transfer'::character varying, 'momo'::character varying, 'vnpay'::character varying])::text[]))),
    CONSTRAINT payments_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'completed'::character varying, 'refunded'::character varying, 'failed'::character varying])::text[])))
);


ALTER TABLE public.payments OWNER TO postgres;

--
-- TOC entry 237 (class 1259 OID 21029)
-- Name: payments_payment_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.payments_payment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.payments_payment_id_seq OWNER TO postgres;

--
-- TOC entry 5499 (class 0 OID 0)
-- Dependencies: 237
-- Name: payments_payment_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.payments_payment_id_seq OWNED BY public.payments.payment_id;


--
-- TOC entry 223 (class 1259 OID 20853)
-- Name: promotions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.promotions (
    promotion_id integer NOT NULL,
    code character varying(30) NOT NULL,
    discount numeric(5,2) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    CONSTRAINT promotions_check CHECK ((end_date >= start_date)),
    CONSTRAINT promotions_discount_check CHECK (((discount >= (0)::numeric) AND (discount <= (100)::numeric)))
);


ALTER TABLE public.promotions OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 20852)
-- Name: promotions_promotion_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.promotions_promotion_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.promotions_promotion_id_seq OWNER TO postgres;

--
-- TOC entry 5500 (class 0 OID 0)
-- Dependencies: 222
-- Name: promotions_promotion_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.promotions_promotion_id_seq OWNED BY public.promotions.promotion_id;


--
-- TOC entry 240 (class 1259 OID 21051)
-- Name: reviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.reviews (
    review_id integer NOT NULL,
    booking_id integer NOT NULL,
    rating integer NOT NULL,
    comment text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


ALTER TABLE public.reviews OWNER TO postgres;

--
-- TOC entry 239 (class 1259 OID 21050)
-- Name: reviews_review_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.reviews_review_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reviews_review_id_seq OWNER TO postgres;

--
-- TOC entry 5501 (class 0 OID 0)
-- Dependencies: 239
-- Name: reviews_review_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.reviews_review_id_seq OWNED BY public.reviews.review_id;


--
-- TOC entry 232 (class 1259 OID 20943)
-- Name: room_amenities; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.room_amenities (
    room_id integer NOT NULL,
    amenity_id integer NOT NULL
);


ALTER TABLE public.room_amenities OWNER TO postgres;

--
-- TOC entry 227 (class 1259 OID 20893)
-- Name: room_types; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.room_types (
    room_type_id integer NOT NULL,
    type_name character varying(60) NOT NULL,
    description text
);


ALTER TABLE public.room_types OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 20892)
-- Name: room_types_room_type_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.room_types_room_type_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.room_types_room_type_id_seq OWNER TO postgres;

--
-- TOC entry 5502 (class 0 OID 0)
-- Dependencies: 226
-- Name: room_types_room_type_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.room_types_room_type_id_seq OWNED BY public.room_types.room_type_id;


--
-- TOC entry 229 (class 1259 OID 20904)
-- Name: rooms; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rooms (
    room_id integer NOT NULL,
    homestay_id integer NOT NULL,
    room_type_id integer NOT NULL,
    room_name character varying(60) NOT NULL,
    price numeric(12,2) NOT NULL,
    capacity integer NOT NULL,
    status character varying(20) DEFAULT 'available'::character varying NOT NULL,
    CONSTRAINT rooms_capacity_check CHECK ((capacity > 0)),
    CONSTRAINT rooms_price_check CHECK ((price > (0)::numeric)),
    CONSTRAINT rooms_status_check CHECK (((status)::text = ANY ((ARRAY['available'::character varying, 'booked'::character varying, 'occupied'::character varying, 'maintenance'::character varying])::text[])))
);


ALTER TABLE public.rooms OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 20903)
-- Name: rooms_room_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.rooms_room_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.rooms_room_id_seq OWNER TO postgres;

--
-- TOC entry 5503 (class 0 OID 0)
-- Dependencies: 228
-- Name: rooms_room_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.rooms_room_id_seq OWNED BY public.rooms.room_id;


--
-- TOC entry 242 (class 1259 OID 21071)
-- Name: staff_assignments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.staff_assignments (
    assignment_id integer NOT NULL,
    staff_id integer NOT NULL,
    homestay_id integer NOT NULL,
    assigned_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.staff_assignments OWNER TO postgres;

--
-- TOC entry 241 (class 1259 OID 21070)
-- Name: staff_assignments_assignment_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.staff_assignments_assignment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.staff_assignments_assignment_id_seq OWNER TO postgres;

--
-- TOC entry 5504 (class 0 OID 0)
-- Dependencies: 241
-- Name: staff_assignments_assignment_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.staff_assignments_assignment_id_seq OWNED BY public.staff_assignments.assignment_id;


--
-- TOC entry 221 (class 1259 OID 20831)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    user_id integer NOT NULL,
    email character varying(120) NOT NULL,
    password character varying(255) NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(20),
    role character varying(10) NOT NULL,
    status character varying(10) DEFAULT 'active'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['customer'::character varying, 'staff'::character varying, 'admin'::character varying])::text[]))),
    CONSTRAINT users_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'banned'::character varying])::text[])))
);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 20830)
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_user_id_seq OWNER TO postgres;

--
-- TOC entry 5505 (class 0 OID 0)
-- Dependencies: 220
-- Name: users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_user_id_seq OWNED BY public.users.user_id;


--
-- TOC entry 244 (class 1259 OID 21110)
-- Name: v_revenue_by_owner; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_revenue_by_owner AS
 SELECT u.user_id AS owner_id,
    u.full_name AS owner_name,
    sum(p.amount) AS total_revenue
   FROM (((public.payments p
     JOIN public.bookings b ON ((b.booking_id = p.booking_id)))
     JOIN public.homestays h ON ((h.homestay_id = b.homestay_id)))
     JOIN public.users u ON ((u.user_id = h.owner_id)))
  WHERE ((p.status)::text = 'completed'::text)
  GROUP BY u.user_id, u.full_name;


ALTER VIEW public.v_revenue_by_owner OWNER TO postgres;

--
-- TOC entry 243 (class 1259 OID 21105)
-- Name: v_revenue_monthly; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_revenue_monthly AS
 SELECT h.homestay_id,
    h.name AS homestay_name,
    (date_trunc('month'::text, p.paid_at))::date AS month,
    sum(p.amount) AS total_revenue
   FROM ((public.payments p
     JOIN public.bookings b ON ((b.booking_id = p.booking_id)))
     JOIN public.homestays h ON ((h.homestay_id = b.homestay_id)))
  WHERE ((p.status)::text = 'completed'::text)
  GROUP BY h.homestay_id, h.name, (date_trunc('month'::text, p.paid_at));


ALTER VIEW public.v_revenue_monthly OWNER TO postgres;

--
-- TOC entry 245 (class 1259 OID 21115)
-- Name: v_revenue_per_homestay; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_revenue_per_homestay AS
 SELECT h.owner_id,
    h.homestay_id,
    h.name AS homestay_name,
    h.city,
    COALESCE(sum(p.amount), (0)::numeric) AS total_revenue
   FROM ((public.homestays h
     LEFT JOIN public.bookings b ON ((b.homestay_id = h.homestay_id)))
     LEFT JOIN public.payments p ON (((p.booking_id = b.booking_id) AND ((p.status)::text = 'completed'::text))))
  GROUP BY h.owner_id, h.homestay_id, h.name, h.city;


ALTER VIEW public.v_revenue_per_homestay OWNER TO postgres;

--
-- TOC entry 246 (class 1259 OID 21120)
-- Name: v_room_occupancy; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_room_occupancy AS
 SELECT r.room_id,
    r.room_name,
    h.homestay_id,
    h.name AS homestay_name,
    count(bd.detail_id) FILTER (WHERE ((bd.status)::text = ANY ((ARRAY['confirmed'::character varying, 'checked_in'::character varying, 'completed'::character varying])::text[]))) AS total_bookings,
    COALESCE(sum((upper(bd.stay_period) - lower(bd.stay_period))) FILTER (WHERE ((bd.status)::text = ANY ((ARRAY['confirmed'::character varying, 'checked_in'::character varying, 'completed'::character varying])::text[]))), (0)::bigint) AS total_booked_days
   FROM ((public.rooms r
     JOIN public.homestays h ON ((h.homestay_id = r.homestay_id)))
     LEFT JOIN public.booking_details bd ON ((bd.room_id = r.room_id)))
  GROUP BY r.room_id, r.room_name, h.homestay_id, h.name;


ALTER VIEW public.v_room_occupancy OWNER TO postgres;

--
-- TOC entry 5228 (class 2604 OID 20936)
-- Name: amenities amenity_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.amenities ALTER COLUMN amenity_id SET DEFAULT nextval('public.amenities_amenity_id_seq'::regclass);


--
-- TOC entry 5233 (class 2604 OID 21002)
-- Name: booking_details detail_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.booking_details ALTER COLUMN detail_id SET DEFAULT nextval('public.booking_details_detail_id_seq'::regclass);


--
-- TOC entry 5229 (class 2604 OID 20964)
-- Name: bookings booking_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings ALTER COLUMN booking_id SET DEFAULT nextval('public.bookings_booking_id_seq'::regclass);


--
-- TOC entry 5223 (class 2604 OID 20872)
-- Name: homestays homestay_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.homestays ALTER COLUMN homestay_id SET DEFAULT nextval('public.homestays_homestay_id_seq'::regclass);


--
-- TOC entry 5235 (class 2604 OID 21033)
-- Name: payments payment_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payments ALTER COLUMN payment_id SET DEFAULT nextval('public.payments_payment_id_seq'::regclass);


--
-- TOC entry 5222 (class 2604 OID 20856)
-- Name: promotions promotion_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.promotions ALTER COLUMN promotion_id SET DEFAULT nextval('public.promotions_promotion_id_seq'::regclass);


--
-- TOC entry 5237 (class 2604 OID 21054)
-- Name: reviews review_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews ALTER COLUMN review_id SET DEFAULT nextval('public.reviews_review_id_seq'::regclass);


--
-- TOC entry 5225 (class 2604 OID 20896)
-- Name: room_types room_type_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.room_types ALTER COLUMN room_type_id SET DEFAULT nextval('public.room_types_room_type_id_seq'::regclass);


--
-- TOC entry 5226 (class 2604 OID 20907)
-- Name: rooms room_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rooms ALTER COLUMN room_id SET DEFAULT nextval('public.rooms_room_id_seq'::regclass);


--
-- TOC entry 5239 (class 2604 OID 21074)
-- Name: staff_assignments assignment_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff_assignments ALTER COLUMN assignment_id SET DEFAULT nextval('public.staff_assignments_assignment_id_seq'::regclass);


--
-- TOC entry 5219 (class 2604 OID 20834)
-- Name: users user_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN user_id SET DEFAULT nextval('public.users_user_id_seq'::regclass);


--
-- TOC entry 5477 (class 0 OID 20933)
-- Dependencies: 231
-- Data for Name: amenities; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.amenities (amenity_id, name) FROM stdin;
1	Wi-Fi
2	Điều hòa
3	Nóng lạnh
4	Tivi
5	Bếp
6	Hồ bơi
7	Bãi đỗ xe
\.


--
-- TOC entry 5482 (class 0 OID 20999)
-- Dependencies: 236
-- Data for Name: booking_details; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.booking_details (detail_id, booking_id, room_id, price_at_book, stay_period, status) FROM stdin;
2	2	4	500000.00	[2025-06-12,2025-06-15)	confirmed
3	3	6	900000.00	[2025-07-01,2025-07-04)	confirmed
1	1	1	450000.00	[2025-06-10,2025-06-13)	cancelled
5	5	1	450000.00	[2025-06-11,2025-06-12)	pending
\.


--
-- TOC entry 5480 (class 0 OID 20961)
-- Dependencies: 234
-- Data for Name: bookings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.bookings (booking_id, customer_id, homestay_id, promotion_id, check_in, check_out, total_price, status, created_at) FROM stdin;
2	6	2	\N	2025-06-12	2025-06-15	1500000.00	confirmed	2026-11-25 19:30:30.699868
3	5	3	\N	2025-07-01	2025-07-04	2700000.00	confirmed	2026-11-25 19:30:30.699868
1	5	1	1	2025-06-10	2025-06-13	1215000.00	cancelled	2026-11-25 19:30:30.699868
5	6	1	\N	2025-06-11	2025-06-12	450000.00	pending	2026-11-25 19:32:06.487079
\.


--
-- TOC entry 5471 (class 0 OID 20869)
-- Dependencies: 225
-- Data for Name: homestays; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.homestays (homestay_id, owner_id, name, address, city, district, description, status) FROM stdin;
1	1	Đà Lạt Pine Hill	12 Trần Phú	Đà Lạt	TP Đà Lạt	Homestay view đồi thông	active
2	1	Hội An Riverside	45 Bạch Đằng	Hội An	Minh An	Ven sông Hoài	active
3	1	Phú Quốc Sunset	88 Trần Hưng Đạo	Phú Quốc	Dương Đông	Sát biển	active
4	2	Hà Nội Old Quarter	10 Hàng Bạc	Hà Nội	Hoàn Kiếm	Trung tâm phố cổ	active
\.


--
-- TOC entry 5484 (class 0 OID 21030)
-- Dependencies: 238
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.payments (payment_id, booking_id, amount, method, status, paid_at) FROM stdin;
1	1	1215000.00	momo	completed	2025-06-10 10:00:00
2	2	1500000.00	vnpay	completed	2025-06-11 14:30:00
3	3	2700000.00	bank_transfer	completed	2025-07-01 09:15:00
\.


--
-- TOC entry 5469 (class 0 OID 20853)
-- Dependencies: 223
-- Data for Name: promotions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.promotions (promotion_id, code, discount, start_date, end_date) FROM stdin;
1	SUMMER10	10.00	2025-05-01	2025-08-31
2	WELCOME5	5.00	2025-01-01	2025-12-31
\.


--
-- TOC entry 5486 (class 0 OID 21051)
-- Dependencies: 240
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.reviews (review_id, booking_id, rating, comment, created_at) FROM stdin;
1	1	5	Phòng sạch, view đẹp	2026-11-25 19:30:30.699868
2	2	4	Vị trí tốt, hơi ồn buổi tối	2026-11-25 19:30:30.699868
\.


--
-- TOC entry 5478 (class 0 OID 20943)
-- Dependencies: 232
-- Data for Name: room_amenities; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.room_amenities (room_id, amenity_id) FROM stdin;
1	1
1	2
1	3
2	1
2	2
2	3
2	4
3	1
3	2
3	5
3	6
4	1
4	2
4	3
5	1
5	2
5	4
6	1
6	2
6	6
6	7
\.


--
-- TOC entry 5473 (class 0 OID 20893)
-- Dependencies: 227
-- Data for Name: room_types; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.room_types (room_type_id, type_name, description) FROM stdin;
1	Standard	Phòng tiêu chuẩn
2	Deluxe	Phòng cao cấp
3	Suite	Phòng hạng sang
\.


--
-- TOC entry 5475 (class 0 OID 20904)
-- Dependencies: 229
-- Data for Name: rooms; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rooms (room_id, homestay_id, room_type_id, room_name, price, capacity, status) FROM stdin;
1	1	1	P101	450000.00	2	available
2	1	2	P102	700000.00	3	available
3	1	3	P103	1200000.00	4	available
4	2	1	H201	500000.00	2	available
5	2	2	H202	800000.00	4	available
6	3	2	PQ301	900000.00	3	available
7	3	3	PQ302	1500000.00	5	available
8	4	1	HN401	600000.00	2	available
\.


--
-- TOC entry 5488 (class 0 OID 21071)
-- Dependencies: 242
-- Data for Name: staff_assignments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.staff_assignments (assignment_id, staff_id, homestay_id, assigned_at) FROM stdin;
1	3	1	2026-11-25 19:29:22.012661
2	3	2	2026-11-25 19:29:22.012661
3	3	3	2026-11-25 19:29:22.012661
4	4	4	2026-11-25 19:29:22.012661
\.


--
-- TOC entry 5467 (class 0 OID 20831)
-- Dependencies: 221
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (user_id, email, password, full_name, phone, role, status, created_at) FROM stdin;
1	owner1@gmail.com	hash1	Trần Văn A	0901111111	admin	active	2026-11-25 19:29:22.012661
2	owner2@gmail.com	hash2	Lê Thị B	0902222222	admin	active	2026-11-25 19:29:22.012661
3	staff1@gmail.com	hash3	Nguyễn Mạnh Hà	0903333333	staff	active	2026-11-25 19:29:22.012661
4	staff2@gmail.com	hash4	Nguyễn Đình Nam	0904444444	staff	active	2026-11-25 19:29:22.012661
5	cust1@gmail.com	hash5	Phạm Thế Khôi Nguyên	0905555555	customer	active	2026-11-25 19:29:22.012661
6	cust2@gmail.com	hash6	Nguyễn Văn Độ	0906666666	customer	active	2026-11-25 19:29:22.012661
\.


--
-- TOC entry 5506 (class 0 OID 0)
-- Dependencies: 230
-- Name: amenities_amenity_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.amenities_amenity_id_seq', 7, true);


--
-- TOC entry 5507 (class 0 OID 0)
-- Dependencies: 235
-- Name: booking_details_detail_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.booking_details_detail_id_seq', 5, true);


--
-- TOC entry 5508 (class 0 OID 0)
-- Dependencies: 233
-- Name: bookings_booking_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.bookings_booking_id_seq', 5, true);


--
-- TOC entry 5509 (class 0 OID 0)
-- Dependencies: 224
-- Name: homestays_homestay_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.homestays_homestay_id_seq', 4, true);


--
-- TOC entry 5510 (class 0 OID 0)
-- Dependencies: 237
-- Name: payments_payment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.payments_payment_id_seq', 3, true);


--
-- TOC entry 5511 (class 0 OID 0)
-- Dependencies: 222
-- Name: promotions_promotion_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.promotions_promotion_id_seq', 2, true);


--
-- TOC entry 5512 (class 0 OID 0)
-- Dependencies: 239
-- Name: reviews_review_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.reviews_review_id_seq', 2, true);


--
-- TOC entry 5513 (class 0 OID 0)
-- Dependencies: 226
-- Name: room_types_room_type_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.room_types_room_type_id_seq', 3, true);


--
-- TOC entry 5514 (class 0 OID 0)
-- Dependencies: 228
-- Name: rooms_room_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.rooms_room_id_seq', 8, true);


--
-- TOC entry 5515 (class 0 OID 0)
-- Dependencies: 241
-- Name: staff_assignments_assignment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.staff_assignments_assignment_id_seq', 4, true);


--
-- TOC entry 5516 (class 0 OID 0)
-- Dependencies: 220
-- Name: users_user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_user_id_seq', 6, true);


--
-- TOC entry 5276 (class 2606 OID 20942)
-- Name: amenities amenities_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.amenities
    ADD CONSTRAINT amenities_name_key UNIQUE (name);


--
-- TOC entry 5278 (class 2606 OID 20940)
-- Name: amenities amenities_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.amenities
    ADD CONSTRAINT amenities_pkey PRIMARY KEY (amenity_id);


--
-- TOC entry 5286 (class 2606 OID 21015)
-- Name: booking_details booking_details_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.booking_details
    ADD CONSTRAINT booking_details_pkey PRIMARY KEY (detail_id);


--
-- TOC entry 5282 (class 2606 OID 20980)
-- Name: bookings bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_pkey PRIMARY KEY (booking_id);


--
-- TOC entry 5267 (class 2606 OID 20884)
-- Name: homestays homestays_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.homestays
    ADD CONSTRAINT homestays_pkey PRIMARY KEY (homestay_id);


--
-- TOC entry 5289 (class 2606 OID 21017)
-- Name: booking_details no_overlap_booking; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.booking_details
    ADD CONSTRAINT no_overlap_booking EXCLUDE USING gist (room_id WITH =, stay_period WITH &&) WHERE (((status)::text = ANY ((ARRAY['pending'::character varying, 'confirmed'::character varying, 'checked_in'::character varying])::text[])));


--
-- TOC entry 5291 (class 2606 OID 21044)
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (payment_id);


--
-- TOC entry 5263 (class 2606 OID 20867)
-- Name: promotions promotions_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.promotions
    ADD CONSTRAINT promotions_code_key UNIQUE (code);


--
-- TOC entry 5265 (class 2606 OID 20865)
-- Name: promotions promotions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.promotions
    ADD CONSTRAINT promotions_pkey PRIMARY KEY (promotion_id);


--
-- TOC entry 5293 (class 2606 OID 21064)
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (review_id);


--
-- TOC entry 5280 (class 2606 OID 20949)
-- Name: room_amenities room_amenities_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.room_amenities
    ADD CONSTRAINT room_amenities_pkey PRIMARY KEY (room_id, amenity_id);


--
-- TOC entry 5271 (class 2606 OID 20902)
-- Name: room_types room_types_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.room_types
    ADD CONSTRAINT room_types_pkey PRIMARY KEY (room_type_id);


--
-- TOC entry 5274 (class 2606 OID 20920)
-- Name: rooms rooms_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_pkey PRIMARY KEY (room_id);


--
-- TOC entry 5295 (class 2606 OID 21081)
-- Name: staff_assignments staff_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff_assignments
    ADD CONSTRAINT staff_assignments_pkey PRIMARY KEY (assignment_id);


--
-- TOC entry 5297 (class 2606 OID 21083)
-- Name: staff_assignments staff_assignments_staff_id_homestay_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff_assignments
    ADD CONSTRAINT staff_assignments_staff_id_homestay_id_key UNIQUE (staff_id, homestay_id);


--
-- TOC entry 5259 (class 2606 OID 20851)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 5261 (class 2606 OID 20849)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- TOC entry 5287 (class 1259 OID 21028)
-- Name: idx_bd_room; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_bd_room ON public.booking_details USING btree (room_id);


--
-- TOC entry 5283 (class 1259 OID 20996)
-- Name: idx_bookings_customer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_bookings_customer ON public.bookings USING btree (customer_id);


--
-- TOC entry 5284 (class 1259 OID 20997)
-- Name: idx_bookings_homestay; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_bookings_homestay ON public.bookings USING btree (homestay_id);


--
-- TOC entry 5268 (class 1259 OID 20890)
-- Name: idx_homestays_city; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_homestays_city ON public.homestays USING btree (city);


--
-- TOC entry 5269 (class 1259 OID 20891)
-- Name: idx_homestays_owner; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_homestays_owner ON public.homestays USING btree (owner_id);


--
-- TOC entry 5272 (class 1259 OID 20931)
-- Name: idx_rooms_homestay; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_rooms_homestay ON public.rooms USING btree (homestay_id);


--
-- TOC entry 5312 (class 2620 OID 21099)
-- Name: bookings trg_refresh_bd_period; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_refresh_bd_period AFTER UPDATE OF check_in, check_out ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.fn_refresh_bd_period();


--
-- TOC entry 5314 (class 2620 OID 21095)
-- Name: booking_details trg_set_bd_period; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_bd_period BEFORE INSERT ON public.booking_details FOR EACH ROW EXECUTE FUNCTION public.fn_set_bd_period();


--
-- TOC entry 5313 (class 2620 OID 21097)
-- Name: bookings trg_sync_bd_status; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_sync_bd_status AFTER UPDATE OF status ON public.bookings FOR EACH ROW WHEN (((old.status)::text IS DISTINCT FROM (new.status)::text)) EXECUTE FUNCTION public.fn_sync_bd_status();


--
-- TOC entry 5306 (class 2606 OID 21018)
-- Name: booking_details booking_details_booking_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.booking_details
    ADD CONSTRAINT booking_details_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE CASCADE;


--
-- TOC entry 5307 (class 2606 OID 21023)
-- Name: booking_details booking_details_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.booking_details
    ADD CONSTRAINT booking_details_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(room_id);


--
-- TOC entry 5303 (class 2606 OID 20981)
-- Name: bookings bookings_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.users(user_id);


--
-- TOC entry 5304 (class 2606 OID 20986)
-- Name: bookings bookings_homestay_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_homestay_id_fkey FOREIGN KEY (homestay_id) REFERENCES public.homestays(homestay_id);


--
-- TOC entry 5305 (class 2606 OID 20991)
-- Name: bookings bookings_promotion_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_promotion_id_fkey FOREIGN KEY (promotion_id) REFERENCES public.promotions(promotion_id);


--
-- TOC entry 5298 (class 2606 OID 20885)
-- Name: homestays homestays_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.homestays
    ADD CONSTRAINT homestays_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(user_id) ON DELETE RESTRICT;


--
-- TOC entry 5308 (class 2606 OID 21045)
-- Name: payments payments_booking_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE CASCADE;


--
-- TOC entry 5309 (class 2606 OID 21065)
-- Name: reviews reviews_booking_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE CASCADE;


--
-- TOC entry 5301 (class 2606 OID 20955)
-- Name: room_amenities room_amenities_amenity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.room_amenities
    ADD CONSTRAINT room_amenities_amenity_id_fkey FOREIGN KEY (amenity_id) REFERENCES public.amenities(amenity_id) ON DELETE CASCADE;


--
-- TOC entry 5302 (class 2606 OID 20950)
-- Name: room_amenities room_amenities_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.room_amenities
    ADD CONSTRAINT room_amenities_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(room_id) ON DELETE CASCADE;


--
-- TOC entry 5299 (class 2606 OID 20921)
-- Name: rooms rooms_homestay_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_homestay_id_fkey FOREIGN KEY (homestay_id) REFERENCES public.homestays(homestay_id) ON DELETE CASCADE;


--
-- TOC entry 5300 (class 2606 OID 20926)
-- Name: rooms rooms_room_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_room_type_id_fkey FOREIGN KEY (room_type_id) REFERENCES public.room_types(room_type_id);


--
-- TOC entry 5310 (class 2606 OID 21089)
-- Name: staff_assignments staff_assignments_homestay_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff_assignments
    ADD CONSTRAINT staff_assignments_homestay_id_fkey FOREIGN KEY (homestay_id) REFERENCES public.homestays(homestay_id) ON DELETE CASCADE;


--
-- TOC entry 5311 (class 2606 OID 21084)
-- Name: staff_assignments staff_assignments_staff_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff_assignments
    ADD CONSTRAINT staff_assignments_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


-- Completed on 2026-11-25 19:35:08

--
-- PostgreSQL database dump complete
--

\unrestrict 21N1MPXGeJ0sjL09ixDt1Od6q7dAtiJmdZlg1pzYTAX8Cl01OygvXBdMeiTSp2R

