CREATE TABLE `alert_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`skuId` int NOT NULL,
	`alertType` enum('stockout','overstock') NOT NULL,
	`severity` enum('critical','warning','info') NOT NULL,
	`status` enum('active','resolved','ignored') DEFAULT 'active',
	`stockoutDays` int,
	`sellableDays` int,
	`suggestedQty` int,
	`message` text,
	`resolvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `alert_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `forecast_results` (
	`id` int AUTO_INCREMENT NOT NULL,
	`skuId` int NOT NULL,
	`forecastDate` timestamp NOT NULL,
	`forecastDays` int DEFAULT 60,
	`totalForecast` int DEFAULT 0,
	`dailyAvgForecast` decimal(8,2) DEFAULT '0',
	`confidence` decimal(5,2) DEFAULT '0',
	`forecastBasis` text,
	`dailyBreakdown` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `forecast_results_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inventory_snapshots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`skuId` int NOT NULL,
	`snapshotDate` timestamp NOT NULL,
	`fbaStock` int DEFAULT 0,
	`fbaInbound` int DEFAULT 0,
	`localStock` int DEFAULT 0,
	`factoryInbound` int DEFAULT 0,
	`totalStock` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `inventory_snapshots_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `replenishment_suggestions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`skuId` int NOT NULL,
	`suggestedQty` int NOT NULL,
	`urgency` enum('urgent','normal','low') DEFAULT 'normal',
	`suggestedOrderDate` timestamp,
	`estimatedArrivalDate` timestamp,
	`reason` text,
	`status` enum('pending','ordered','received','cancelled') DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `replenishment_suggestions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sales_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`skuId` int NOT NULL,
	`saleDate` timestamp NOT NULL,
	`quantity` int DEFAULT 0,
	`revenue` decimal(10,2) DEFAULT '0',
	`returns` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sales_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `skus` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sku` varchar(64) NOT NULL,
	`asin` varchar(32),
	`productName` varchar(255) NOT NULL,
	`category` varchar(64),
	`marketplace` varchar(32) DEFAULT 'US',
	`shopName` varchar(64),
	`imageUrl` varchar(512),
	`price` decimal(10,2),
	`costPrice` decimal(10,2),
	`weight` decimal(8,2),
	`leadTimeDays` int DEFAULT 30,
	`safetyStockDays` int DEFAULT 15,
	`isActive` enum('1','0') DEFAULT '1',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `skus_id` PRIMARY KEY(`id`),
	CONSTRAINT `skus_sku_unique` UNIQUE(`sku`)
);
