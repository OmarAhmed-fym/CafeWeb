ALTER TABLE "categories" ADD COLUMN "icon" text DEFAULT '🍽️' NOT NULL;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "icon" text DEFAULT '☕' NOT NULL;--> statement-breakpoint
UPDATE "categories" SET "icon" = '☕' WHERE "name_en" = 'Hot Drinks';--> statement-breakpoint
UPDATE "categories" SET "icon" = '🧊' WHERE "name_en" = 'Cold Drinks';--> statement-breakpoint
UPDATE "categories" SET "icon" = '🍩' WHERE "name_en" = 'Desserts';--> statement-breakpoint
UPDATE "items" SET "icon" = '☕' WHERE "name_en" = 'Turkish Coffee';--> statement-breakpoint
UPDATE "items" SET "icon" = '🥛' WHERE "name_en" = 'Latte';--> statement-breakpoint
UPDATE "items" SET "icon" = '🍵' WHERE "name_en" = 'Mint Tea';--> statement-breakpoint
UPDATE "items" SET "icon" = '🧋' WHERE "name_en" = 'Iced Latte';--> statement-breakpoint
UPDATE "items" SET "icon" = '🥭' WHERE "name_en" = 'Mango Juice';--> statement-breakpoint
UPDATE "items" SET "icon" = '🍰' WHERE "name_en" = 'Cheesecake';--> statement-breakpoint
UPDATE "items" SET "icon" = '🍫' WHERE "name_en" = 'Brownie';
