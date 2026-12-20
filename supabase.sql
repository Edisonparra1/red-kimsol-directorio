-- Ejecutar una vez en el editor SQL del proyecto Supabase.
-- La tabla contiene exclusivamente los campos visibles en el directorio.
CREATE TABLE IF NOT EXISTS public.directorio_entidades (
    id integer PRIMARY KEY,
    nombre text NOT NULL,
    tipo text NOT NULL DEFAULT '',
    pais text NOT NULL DEFAULT '',
    ubicacion text NOT NULL DEFAULT '',
    ambitos text NOT NULL DEFAULT '',
    web text NOT NULL DEFAULT '',
    instagram text NOT NULL DEFAULT '',
    facebook text NOT NULL DEFAULT '',
    linkedin text NOT NULL DEFAULT '',
    actualizado timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.directorio_entidades ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.directorio_entidades FROM anon, authenticated;
GRANT SELECT ON public.directorio_entidades TO anon;
DROP POLICY IF EXISTS leer_directorio ON public.directorio_entidades;
CREATE POLICY leer_directorio ON public.directorio_entidades
    FOR SELECT TO anon USING (true);

-- Acceso a la cola de revisión: solo usuarios de Supabase Auth autorizados.
CREATE TABLE IF NOT EXISTS public.aprobadores (
    user_id uuid PRIMARY KEY
);
ALTER TABLE public.aprobadores ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.aprobadores FROM anon, authenticated;
GRANT SELECT ON public.aprobadores TO authenticated;
DROP POLICY IF EXISTS ver_propia_autorizacion ON public.aprobadores;
CREATE POLICY ver_propia_autorizacion ON public.aprobadores
    FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.candidatos_revision (
    id integer PRIMARY KEY,
    nombre text NOT NULL,
    url text NOT NULL DEFAULT '',
    red text NOT NULL DEFAULT '',
    descripcion text NOT NULL DEFAULT '',
    pais text NOT NULL DEFAULT '',
    ambitos text NOT NULL DEFAULT '',
    puntaje integer,
    razon text NOT NULL DEFAULT '',
    duplicados jsonb NOT NULL DEFAULT '[]'::jsonb,
    encontrado timestamptz,
    actualizado timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.candidatos_revision ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.candidatos_revision FROM anon, authenticated;
GRANT SELECT ON public.candidatos_revision TO authenticated;
DROP POLICY IF EXISTS ver_candidatos ON public.candidatos_revision;
CREATE POLICY ver_candidatos ON public.candidatos_revision
    FOR SELECT TO authenticated USING (
        EXISTS (SELECT 1 FROM public.aprobadores a WHERE a.user_id = auth.uid())
    );

CREATE TABLE IF NOT EXISTS public.decisiones_revision (
    candidato_id integer PRIMARY KEY,
    accion text NOT NULL CHECK (accion IN ('aprobar', 'descartar')),
    duplicados_revisados boolean NOT NULL DEFAULT false,
    decidido_por uuid NOT NULL,
    decidido_en timestamptz NOT NULL DEFAULT now(),
    aplicado_en timestamptz,
    error text NOT NULL DEFAULT ''
);
ALTER TABLE public.decisiones_revision ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.decisiones_revision FROM anon, authenticated;
GRANT SELECT, INSERT ON public.decisiones_revision TO authenticated;
DROP POLICY IF EXISTS ver_decisiones ON public.decisiones_revision;
CREATE POLICY ver_decisiones ON public.decisiones_revision
    FOR SELECT TO authenticated USING (
        EXISTS (SELECT 1 FROM public.aprobadores a WHERE a.user_id = auth.uid())
    );
DROP POLICY IF EXISTS registrar_decision ON public.decisiones_revision;
CREATE POLICY registrar_decision ON public.decisiones_revision
    FOR INSERT TO authenticated WITH CHECK (
        decidido_por = auth.uid() AND aplicado_en IS NULL AND error = ''
        AND EXISTS (SELECT 1 FROM public.aprobadores a WHERE a.user_id = auth.uid())
        AND EXISTS (
            SELECT 1 FROM public.candidatos_revision c
            WHERE c.id = candidato_id
              AND (accion = 'descartar' OR jsonb_array_length(c.duplicados) = 0
                   OR duplicados_revisados)
        )
    );

-- Tras crear una cuenta en Authentication → Users, autorízala una vez en SQL:
-- INSERT INTO public.aprobadores (user_id)
-- SELECT id FROM auth.users WHERE email = 'tu-correo@example.com'
-- ON CONFLICT DO NOTHING;
