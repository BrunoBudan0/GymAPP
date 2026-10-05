CREATE TABLE `configuracoes` (
	`chave` text PRIMARY KEY NOT NULL,
	`valor` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `exercicios` (
	`id` text PRIMARY KEY NOT NULL,
	`nome` text NOT NULL,
	`nome_normalizado` text NOT NULL,
	`grupo_muscular` text,
	`equipamento` text,
	`observacoes` text,
	`criado_em` integer NOT NULL,
	`atualizado_em` integer NOT NULL,
	`excluido_em` integer
);
--> statement-breakpoint
CREATE INDEX `exercicios_nome_idx` ON `exercicios` (`nome_normalizado`);--> statement-breakpoint
CREATE TABLE `hidratacao_registros` (
	`id` text PRIMARY KEY NOT NULL,
	`quantidade_ml` integer NOT NULL,
	`registrado_em` integer NOT NULL,
	`dia` text NOT NULL,
	`criado_em` integer NOT NULL,
	`atualizado_em` integer NOT NULL,
	`excluido_em` integer
);
--> statement-breakpoint
CREATE INDEX `hidratacao_dia_idx` ON `hidratacao_registros` (`dia`);--> statement-breakpoint
CREATE TABLE `refeicoes` (
	`id` text PRIMARY KEY NOT NULL,
	`nome` text NOT NULL,
	`itens` text NOT NULL,
	`registrado_em` integer NOT NULL,
	`dia` text NOT NULL,
	`criado_em` integer NOT NULL,
	`atualizado_em` integer NOT NULL,
	`excluido_em` integer
);
--> statement-breakpoint
CREATE INDEX `refeicoes_dia_idx` ON `refeicoes` (`dia`);--> statement-breakpoint
CREATE TABLE `series_realizadas` (
	`id` text PRIMARY KEY NOT NULL,
	`sessao_id` text NOT NULL,
	`exercicio_id` text NOT NULL,
	`treino_exercicio_id` text,
	`numero_serie` integer NOT NULL,
	`tipo` text DEFAULT 'normal' NOT NULL,
	`carga_kg` real,
	`repeticoes` integer NOT NULL,
	`rpe` real,
	`concluida_em` integer NOT NULL,
	`criado_em` integer NOT NULL,
	`atualizado_em` integer NOT NULL,
	`excluido_em` integer,
	FOREIGN KEY (`sessao_id`) REFERENCES `sessoes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`exercicio_id`) REFERENCES `exercicios`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`treino_exercicio_id`) REFERENCES `treino_exercicios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `series_exercicio_data_idx` ON `series_realizadas` (`exercicio_id`,`concluida_em`);--> statement-breakpoint
CREATE INDEX `series_sessao_idx` ON `series_realizadas` (`sessao_id`);--> statement-breakpoint
CREATE TABLE `sessoes` (
	`id` text PRIMARY KEY NOT NULL,
	`treino_id` text,
	`status` text NOT NULL,
	`iniciada_em` integer NOT NULL,
	`finalizada_em` integer,
	`notas` text,
	`criado_em` integer NOT NULL,
	`atualizado_em` integer NOT NULL,
	`excluido_em` integer,
	FOREIGN KEY (`treino_id`) REFERENCES `treinos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `sessoes_iniciada_idx` ON `sessoes` (`iniciada_em`);--> statement-breakpoint
CREATE TABLE `treino_exercicios` (
	`id` text PRIMARY KEY NOT NULL,
	`treino_id` text NOT NULL,
	`exercicio_id` text NOT NULL,
	`ordem` integer NOT NULL,
	`series_alvo` integer NOT NULL,
	`reps_alvo` text NOT NULL,
	`carga_alvo_kg` real,
	`descanso_series_s` integer NOT NULL,
	`descanso_apos_s` integer NOT NULL,
	`criado_em` integer NOT NULL,
	`atualizado_em` integer NOT NULL,
	`excluido_em` integer,
	FOREIGN KEY (`treino_id`) REFERENCES `treinos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`exercicio_id`) REFERENCES `exercicios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `treino_exercicios_treino_idx` ON `treino_exercicios` (`treino_id`);--> statement-breakpoint
CREATE TABLE `treinos` (
	`id` text PRIMARY KEY NOT NULL,
	`nome` text NOT NULL,
	`descricao` text,
	`ordem` integer NOT NULL,
	`arquivado` integer DEFAULT false NOT NULL,
	`criado_em` integer NOT NULL,
	`atualizado_em` integer NOT NULL,
	`excluido_em` integer
);
