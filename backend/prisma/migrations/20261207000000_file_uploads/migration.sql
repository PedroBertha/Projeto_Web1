-- Envio de arquivos: anexos de qualquer tipo nas tarefas e foto de perfil
-- enviada pelo próprio usuário. Os bytes ficam no PostgreSQL (stored_files),
-- porque a API roda na Vercel sem disco permanente.

-- Anexos deixam de aceitar só imagens.
ALTER TABLE "attachments" DROP CONSTRAINT "attachments_image_check";

-- CreateTable
CREATE TABLE "stored_files" (
    "key" TEXT NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stored_files_pkey" PRIMARY KEY ("key")
);

-- SQL manual (o Prisma não expressa no schema).
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_size_check" CHECK ("size_bytes" > 0);

-- Apagar um anexo apaga o arquivo dele, inclusive quando a tarefa ou o
-- projeto são excluídos (cascata).
CREATE FUNCTION "delete_attachment_file"() RETURNS trigger AS $$
BEGIN
  DELETE FROM "stored_files" WHERE "key" = OLD."storage_key";
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "attachments_delete_file"
  AFTER DELETE ON "attachments"
  FOR EACH ROW EXECUTE FUNCTION "delete_attachment_file"();
