-- Reconstruye la base completa; elimina las tablas existentes.
CREATE DATABASE IF NOT EXISTS `districarnes` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `districarnes`;
SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS=0;
DROP TABLE IF EXISTS `tokens_recuperacion`;
DROP TABLE IF EXISTS `registros_propietario_pendientes`;
DROP TABLE IF EXISTS `schema_migrations`;
DROP TABLE IF EXISTS `auditoria_eventos`;
DROP TABLE IF EXISTS `movimientos_inventario`;
DROP TABLE IF EXISTS `notificaciones`;
DROP TABLE IF EXISTS `historial_pedido`;
DROP TABLE IF EXISTS `pagos_pedido`;
DROP TABLE IF EXISTS `detalle_pedido`;
DROP TABLE IF EXISTS `pedidos`;
DROP TABLE IF EXISTS `horarios_tienda`;
DROP TABLE IF EXISTS `tiendas`;

DROP TABLE IF EXISTS `administradores`;
CREATE TABLE `schema_migrations` (
  `version` varchar(255) NOT NULL,
  `applied_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`version`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `administradores` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `administradores` VALUES (1,'Administrador principal','administrador@districarnes.local','f125ffff0f05bf7483ec556ca92a1482d00b26b825b12e166aca902585be683e',1,'2026-08-31 23:51:56'),(2,'María Gómez','maria.gomez@districarnes.local','80f0ba29e909a928784db26475341a13c968335e56f9f942bd38159e1a988c85',1,'2026-08-31 23:51:56'),(3,'Carlos Ruiz','carlos.ruiz@districarnes.local','d942192b4d18ccc3d97e7e87106f2229c17ee223fc8a51c14f5ece34cbb52cf7',1,'2026-08-31 23:51:56'),(4,'Laura Pérez','laura.perez@districarnes.local','6ca6c99f6f73852b7476b5b1aef94c3b7b97dc923eabe6f2bb71c484a96bfbdc',1,'2026-08-31 23:51:56'),(5,'Andrés Torres','andres.torres@districarnes.local','a8f8e086d09c67e5a440522fb2a32a7b17be73563476dc3cc2d8a09338e85bea',1,'2026-08-31 23:51:56');

DROP TABLE IF EXISTS `auditoria_productos`;
CREATE TABLE `auditoria_productos` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `producto_id` int(10) unsigned NOT NULL,
  `accion` enum('ACTUALIZACION','ELIMINACION') NOT NULL,
  `nombre_anterior` varchar(100) DEFAULT NULL,
  `precio_anterior` decimal(10,2) DEFAULT NULL,
  `precio_nuevo` decimal(10,2) DEFAULT NULL,
  `stock_anterior` decimal(10,3) DEFAULT NULL,
  `stock_nuevo` decimal(10,3) DEFAULT NULL,
  `usuario_bd` varchar(128) NOT NULL,
  `fecha` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `auditoria_productos` VALUES (1,182,'ACTUALIZACION','Atún Fresco - porción 1 kg',51000.00,51000.00,18.000,17.700,'root@localhost','2026-08-31 23:55:45'),(2,203,'ACTUALIZACION','Bacalao - corte premium',62000.00,62000.00,14.000,13.400,'root@localhost','2026-08-31 23:55:45'),(3,17,'ACTUALIZACION','Bondiola de Cerdo',26000.00,26000.00,20.000,19.600,'root@localhost','2026-08-31 23:55:45'),(4,45,'ACTUALIZACION','Anillos de Calamar',27000.00,27000.00,20.000,19.761,'root@localhost','2026-08-31 23:55:45'),(5,163,'ACTUALIZACION','Alas BBQ - corte premium',31000.00,31000.00,14.000,13.600,'root@localhost','2026-08-31 23:55:45'),(6,87,'ACTUALIZACION','Aguja de Res - corte premium',37000.00,37000.00,14.000,13.600,'root@localhost','2026-08-31 23:55:45'),(7,57,'ACTUALIZACION','Bofe de Res',8000.00,8000.00,20.000,18.500,'root@localhost','2026-08-31 23:55:45'),(8,57,'ACTUALIZACION','Bofe de Res',8000.00,8000.00,18.500,18.400,'root@localhost','2026-08-31 23:59:23'),(9,242,'ACTUALIZACION','Chunchullo de Res - porción 1 kg',26000.00,26000.00,18.000,17.050,'root@localhost','2026-08-31 23:59:23'),(10,230,'ACTUALIZACION','Corazón de Cerdo - porción 1 kg',20500.00,20500.00,18.000,17.140,'root@localhost','2026-08-31 23:59:23'),(11,162,'ACTUALIZACION','Alas BBQ - porción 1 kg',26000.00,26000.00,18.000,17.500,'root@localhost','2026-08-31 23:59:23'),(12,161,'ACTUALIZACION','Alas BBQ - porción 500 g',17000.00,17000.00,24.000,23.200,'root@localhost','2026-09-01 00:00:31'),(13,87,'ACTUALIZACION','Aguja de Res - corte premium',37000.00,37000.00,13.600,6.600,'root@localhost','2026-09-01 00:01:47'),(14,20,'ACTUALIZACION','Brazo de Cerdo',17000.00,17000.00,35.000,34.500,'root@localhost','2026-09-01 00:33:48'),(15,105,'ACTUALIZACION','Cabeza de Lomo - porción 500 g',23000.00,23000.00,24.000,23.500,'root@localhost','2026-09-01 00:33:48'),(16,87,'ACTUALIZACION','Aguja de Res - corte premium',37000.00,37000.00,6.600,6.100,'root@localhost','2026-09-01 00:36:16'),(17,86,'ACTUALIZACION','Aguja de Res - porción 1 kg',32000.00,32000.00,18.000,17.500,'root@localhost','2026-09-01 00:36:16'),(18,45,'ACTUALIZACION','Anillos de Calamar',27000.00,27000.00,19.761,18.961,'root@localhost','2026-09-01 00:36:16'),(19,163,'ACTUALIZACION','Alas BBQ - corte premium',31000.00,31000.00,13.600,12.850,'root@localhost','2026-09-01 00:36:16'),(20,20,'ACTUALIZACION','Brazo de Cerdo',17000.00,17000.00,34.500,34.000,'root@localhost','2026-09-01 00:39:15'),(21,107,'ACTUALIZACION','Cabeza de Lomo - corte premium',37000.00,37000.00,14.000,13.600,'root@localhost','2026-09-01 00:39:15'),(22,183,'ACTUALIZACION','Atún Fresco - corte premium',56000.00,56000.00,14.000,13.600,'root@localhost','2026-09-01 00:39:15'),(23,182,'ACTUALIZACION','Atún Fresco - porción 1 kg',51000.00,51000.00,17.700,17.300,'root@localhost','2026-09-01 00:39:15'),(24,28,'ACTUALIZACION','Alitas de Pollo',15000.00,15000.00,50.000,49.600,'root@localhost','2026-09-01 00:39:15'),(25,37,'ACTUALIZACION','Carne Molida de Pollo',16500.00,16500.00,25.000,24.600,'root@localhost','2026-09-01 00:39:15'),(26,88,'ACTUALIZACION','Aguja de Res - porción familiar',42000.00,42000.00,20.000,19.600,'root@localhost','2026-09-01 00:39:15'),(27,64,'ACTUALIZACION','Bife Ancho - porción familiar',52000.00,52000.00,20.000,19.600,'root@localhost','2026-09-01 00:39:15'),(28,243,'ACTUALIZACION','Chunchullo de Res - corte premium',31000.00,31000.00,14.000,13.600,'root@localhost','2026-09-01 00:39:15'),(29,242,'ACTUALIZACION','Chunchullo de Res - porción 1 kg',26000.00,26000.00,17.050,16.650,'root@localhost','2026-09-01 00:39:15'),(30,64,'ACTUALIZACION','Bife Ancho - porción familiar',52000.00,52000.00,19.600,19.100,'root@localhost','2026-09-01 18:44:44'),(31,8,'ACTUALIZACION','Sobrebarriga',24000.00,24000.00,15.000,14.500,'root@localhost','2026-09-01 18:47:40');

DROP TABLE IF EXISTS `categorias`;
CREATE TABLE `categorias` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `categorias` VALUES (1,'Res','2026-08-31 23:51:56'),(2,'Cerdo','2026-08-31 23:51:56'),(3,'Pollo','2026-08-31 23:51:56'),(4,'Pescado','2026-08-31 23:51:56'),(5,'Vísceras','2026-08-31 23:51:56');

DROP TABLE IF EXISTS `detalle_venta`;
CREATE TABLE `detalle_venta` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `venta_id` int(10) unsigned NOT NULL,
  `producto_id` int(10) unsigned NOT NULL,
  `cantidad` decimal(10,3) NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) GENERATED ALWAYS AS (`cantidad` * `precio_unitario`) STORED,
  PRIMARY KEY (`id`),
  KEY `fk_detalle_venta` (`venta_id`),
  KEY `fk_detalle_producto` (`producto_id`),
  CONSTRAINT `fk_detalle_producto` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_detalle_venta` FOREIGN KEY (`venta_id`) REFERENCES `ventas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_detalle_venta_cantidad_positive` CHECK (`cantidad` > 0),
  CONSTRAINT `chk_detalle_venta_precio_nonnegative` CHECK (`precio_unitario` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `detalle_venta` (`id`, `venta_id`, `producto_id`, `cantidad`, `precio_unitario`) VALUES (1,1,182,0.300,51000.00),(2,1,203,0.600,62000.00),(3,1,17,0.400,26000.00),(4,1,45,0.239,27000.00),(5,1,163,0.400,31000.00),(6,1,87,0.400,37000.00),(7,1,57,1.500,8000.00),(8,2,57,0.100,8000.00),(9,2,242,0.950,26000.00),(10,2,230,0.860,20500.00),(11,2,162,0.500,26000.00),(12,3,161,0.800,17000.00),(13,4,87,7.000,37000.00),(14,5,20,0.500,17000.00),(15,5,105,0.500,23000.00),(16,6,87,0.500,37000.00),(17,6,86,0.500,32000.00),(18,6,45,0.800,27000.00),(19,6,163,0.750,31000.00),(20,7,20,0.500,17000.00),(21,7,107,0.400,37000.00),(22,7,183,0.400,56000.00),(23,7,182,0.400,51000.00),(24,7,28,0.400,15000.00),(25,7,37,0.400,16500.00),(26,7,88,0.400,42000.00),(27,7,64,0.400,52000.00),(28,7,243,0.400,31000.00),(29,7,242,0.400,26000.00),(30,8,64,0.500,52000.00),(31,9,8,0.500,24000.00);

DROP TABLE IF EXISTS `movimientos`;
CREATE TABLE `movimientos` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `tipo` enum('pago','devolucion','cancelacion','actualizacion') NOT NULL,
  `monto` decimal(10,2) NOT NULL,
  `fecha` timestamp NOT NULL DEFAULT current_timestamp(),
  `venta_id` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_movimiento_venta` (`venta_id`),
  CONSTRAINT `fk_movimiento_venta` FOREIGN KEY (`venta_id`) REFERENCES `ventas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_movimientos_monto_nonnegative` CHECK (`monto` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `movimientos` VALUES (1,'pago',108553.00,'2026-08-31 23:55:45',1),(2,'pago',56130.00,'2026-08-31 23:59:23',2),(3,'pago',13600.00,'2026-09-01 00:00:31',3),(4,'pago',259000.00,'2026-09-01 00:01:47',4),(5,'pago',20000.00,'2026-09-01 00:33:48',5),(6,'pago',79350.00,'2026-09-01 00:36:16',6),(7,'pago',139100.00,'2026-09-01 00:39:15',7),(8,'pago',26000.00,'2026-09-01 18:44:44',8),(9,'pago',12000.00,'2026-09-01 18:47:40',9);

DROP TABLE IF EXISTS `productos`;
CREATE TABLE `productos` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `tipo_corte` varchar(100) DEFAULT NULL,
  `categoria_id` int(10) unsigned NOT NULL,
  `imagen_url` varchar(255) DEFAULT NULL,
  `unidad_medida` enum('kg','lb','unidad') NOT NULL DEFAULT 'kg',
  `precio` decimal(10,2) NOT NULL,
  `stock` decimal(10,3) NOT NULL DEFAULT 0.000,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `fecha_registro` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_producto_categoria` (`categoria_id`),
  CONSTRAINT `fk_producto_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categorias` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_productos_precio_nonnegative` CHECK (`precio` >= 0),
  CONSTRAINT `chk_productos_stock_nonnegative` CHECK (`stock` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=317 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `productos` VALUES (1,'Punta de Anca','Filete',1,NULL,'kg',38000.00,15.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(2,'Lomo Fino','Medallón',1,NULL,'kg',45000.00,10.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(3,'Carne Molida de Res','Molida',1,NULL,'kg',18000.00,25.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(4,'Chatas de Res','Bife',1,NULL,'kg',34000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(5,'Costilla de Res','Tira',1,NULL,'kg',22000.00,30.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(6,'Muchacho de Res','Corte entero',1,NULL,'kg',28000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(7,'Bola de Pierna','Filete',1,NULL,'kg',26000.00,35.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(8,'Sobrebarriga','Corte entero',1,NULL,'kg',24000.00,14.500,1,'2026-08-31 23:51:56','2026-09-01 18:47:40'),(9,'Falda de Res','Desmechada',1,NULL,'kg',21000.00,30.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(10,'Hígado de Res','Víscera',5,NULL,'kg',12000.00,15.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(11,'Lengua de Res','Entera',5,NULL,'kg',32000.00,8.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(12,'Cola de Res','Troceada',1,NULL,'kg',19000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(13,'Costilla de Cerdo','Costilla',2,NULL,'kg',35000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(14,'Panceta','Bloque',2,NULL,'kg',22000.00,30.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(15,'Chuleta de Cerdo','Con hueso',2,NULL,'kg',21000.00,28.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(16,'Cañón de Cerdo','Filete',2,NULL,'kg',24000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(17,'Bondiola de Cerdo','Corte entero',2,NULL,'kg',26000.00,19.600,1,'2026-08-31 23:51:56','2026-08-31 23:55:45'),(18,'Tocino Barriguero','Tiras',2,NULL,'kg',19500.00,50.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(19,'Pierna de Cerdo','Corte entero',2,NULL,'kg',18500.00,40.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(20,'Brazo de Cerdo','Cubos',2,NULL,'kg',17000.00,34.000,1,'2026-08-31 23:51:56','2026-09-01 00:39:15'),(21,'Carne Molida de Cerdo','Molida',2,NULL,'kg',16000.00,30.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(22,'Solomillo de Cerdo','Filete',2,NULL,'kg',29000.00,15.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(23,'Chicharrón','Troceado',2,NULL,'kg',25000.00,25.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(24,'Codillo de Cerdo','Con hueso',2,NULL,'kg',18000.00,12.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(25,'Chorizo de Cerdo','Embutido',2,NULL,'kg',15000.00,60.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(26,'Pechuga de Pollo','Filete',3,NULL,'kg',18000.00,40.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(27,'Muslos de Pollo','Presa',3,NULL,'kg',12000.00,35.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(28,'Alitas de Pollo','Entera',3,NULL,'kg',15000.00,49.600,1,'2026-08-31 23:51:56','2026-09-01 00:39:15'),(29,'Contramuslos de Pollo','Presa',3,NULL,'kg',13000.00,45.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(30,'Pollo Entero','Entero',3,NULL,'kg',22000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(31,'Menudencias de Pollo','Vísceras',5,NULL,'kg',4500.00,30.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(32,'Filete de Pechuga','Filete delgado',3,NULL,'kg',19500.00,40.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(33,'Pechuga con Hueso','Corte entero',3,NULL,'kg',15000.00,35.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(34,'Pierna Pernil','Presa',3,NULL,'kg',11500.00,55.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(35,'Mollejas de Pollo','Víscera',5,NULL,'kg',7000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(36,'Corazones de Pollo','Víscera',5,NULL,'kg',8500.00,15.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(37,'Carne Molida de Pollo','Molida',3,NULL,'kg',16500.00,24.600,1,'2026-08-31 23:51:56','2026-09-01 00:39:15'),(38,'Chorizo de Pollo','Embutido',3,NULL,'kg',15000.00,35.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(39,'Filete de Tilapia','Filete',4,NULL,'kg',24000.00,12.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(40,'Salmón','Filete con piel',4,NULL,'kg',65000.00,8.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(41,'Trucha','Entera',4,NULL,'kg',28000.00,15.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(42,'Filete de Merluza','Filete',4,NULL,'kg',22000.00,25.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(43,'Róbalo','Filete',4,NULL,'kg',39000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(44,'Camarón Limpio','Sin cáscara',4,NULL,'kg',45000.00,30.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(45,'Anillos de Calamar','Rodajas',4,NULL,'kg',27000.00,18.961,1,'2026-08-31 23:51:56','2026-09-01 00:36:16'),(46,'Bagre','Rodajas',4,NULL,'kg',25000.00,30.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(47,'Filete de Basa','Filete',4,NULL,'kg',15000.00,45.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(48,'Sierra','Posta',4,NULL,'kg',21000.00,25.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(49,'Mojarra Roja','Entera',4,NULL,'kg',17500.00,50.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(50,'Filete de Corvina','Filete',4,NULL,'kg',34000.00,15.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(51,'Langostinos','Con cáscara',4,NULL,'kg',62000.00,15.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(52,'Filete de Dorado','Filete',4,NULL,'kg',31000.00,22.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(53,'Riñón de Res','Víscera limpia',5,NULL,'kg',11000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(54,'Corazón de Res','Víscera limpia',5,NULL,'kg',13500.00,16.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(55,'Mondongo','Callo limpio',5,NULL,'kg',14500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(56,'Librillo de Res','Callo limpio',5,NULL,'kg',15000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(57,'Bofe de Res','Víscera limpia',5,NULL,'kg',8000.00,18.400,1,'2026-08-31 23:51:56','2026-08-31 23:59:23'),(58,'Ubre de Res','Víscera limpia',5,NULL,'kg',9500.00,12.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(59,'Sesos de Res','Víscera limpia',5,NULL,'kg',12500.00,10.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(60,'Criadillas de Res','Víscera limpia',5,NULL,'kg',18000.00,8.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(61,'Bife Ancho - porción 500 g','Filete',1,NULL,'kg',33000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(62,'Bife Ancho - porción 1 kg','Filete',1,NULL,'kg',42000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(63,'Bife Ancho - corte premium','Filete',1,NULL,'kg',47000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(64,'Bife Ancho - porción familiar','Filete',1,NULL,'kg',52000.00,19.100,1,'2026-08-31 23:51:56','2026-09-01 18:44:44'),(65,'Bife Angosto - porción 500 g','Filete',1,NULL,'kg',32000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(66,'Bife Angosto - porción 1 kg','Filete',1,NULL,'kg',41000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(67,'Bife Angosto - corte premium','Filete',1,NULL,'kg',46000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(68,'Bife Angosto - porción familiar','Filete',1,NULL,'kg',51000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(69,'Entraña de Res - porción 500 g','Tira',1,NULL,'kg',30000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(70,'Entraña de Res - porción 1 kg','Tira',1,NULL,'kg',39000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(71,'Entraña de Res - corte premium','Tira',1,NULL,'kg',44000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(72,'Entraña de Res - porción familiar','Tira',1,NULL,'kg',49000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(73,'Tapa de Cuadril - porción 500 g','Corte entero',1,NULL,'kg',29000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(74,'Tapa de Cuadril - porción 1 kg','Corte entero',1,NULL,'kg',38000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(75,'Tapa de Cuadril - corte premium','Corte entero',1,NULL,'kg',43000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(76,'Tapa de Cuadril - porción familiar','Corte entero',1,NULL,'kg',48000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(77,'Ossobuco de Res - porción 500 g','Rodaja con hueso',1,NULL,'kg',21000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(78,'Ossobuco de Res - porción 1 kg','Rodaja con hueso',1,NULL,'kg',30000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(79,'Ossobuco de Res - corte premium','Rodaja con hueso',1,NULL,'kg',35000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(80,'Ossobuco de Res - porción familiar','Rodaja con hueso',1,NULL,'kg',40000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(81,'Pecho de Res - porción 500 g','Corte entero',1,NULL,'kg',20000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(82,'Pecho de Res - porción 1 kg','Corte entero',1,NULL,'kg',29000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(83,'Pecho de Res - corte premium','Corte entero',1,NULL,'kg',34000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(84,'Pecho de Res - porción familiar','Corte entero',1,NULL,'kg',39000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(85,'Aguja de Res - porción 500 g','Filete',1,NULL,'kg',23000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(86,'Aguja de Res - porción 1 kg','Filete',1,NULL,'kg',32000.00,17.500,1,'2026-08-31 23:51:56','2026-09-01 00:36:16'),(87,'Aguja de Res - corte premium','Filete',1,NULL,'kg',37000.00,6.100,1,'2026-08-31 23:51:56','2026-09-01 00:36:16'),(88,'Aguja de Res - porción familiar','Filete',1,NULL,'kg',42000.00,19.600,1,'2026-08-31 23:51:56','2026-09-01 00:39:15'),(89,'Paletero de Res - porción 500 g','Corte entero',1,NULL,'kg',25000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(90,'Paletero de Res - porción 1 kg','Corte entero',1,NULL,'kg',34000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(91,'Paletero de Res - corte premium','Corte entero',1,NULL,'kg',39000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(92,'Paletero de Res - porción familiar','Corte entero',1,NULL,'kg',44000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(93,'Solomo Redondo - porción 500 g','Filete',1,NULL,'kg',31000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(94,'Solomo Redondo - porción 1 kg','Filete',1,NULL,'kg',40000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(95,'Solomo Redondo - corte premium','Filete',1,NULL,'kg',45000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(96,'Solomo Redondo - porción familiar','Filete',1,NULL,'kg',50000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(97,'Solomo Extranjero - porción 500 g','Filete',1,NULL,'kg',35000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(98,'Solomo Extranjero - porción 1 kg','Filete',1,NULL,'kg',44000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(99,'Solomo Extranjero - corte premium','Filete',1,NULL,'kg',49000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(100,'Solomo Extranjero - porción familiar','Filete',1,NULL,'kg',54000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(101,'Lomo de Cerdo - porción 500 g','Filete',2,NULL,'kg',24000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(102,'Lomo de Cerdo - porción 1 kg','Filete',2,NULL,'kg',33000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(103,'Lomo de Cerdo - corte premium','Filete',2,NULL,'kg',38000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(104,'Lomo de Cerdo - porción familiar','Filete',2,NULL,'kg',43000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(105,'Cabeza de Lomo - porción 500 g','Corte entero',2,NULL,'kg',23000.00,23.500,1,'2026-08-31 23:51:56','2026-09-01 00:33:48'),(106,'Cabeza de Lomo - porción 1 kg','Corte entero',2,NULL,'kg',32000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(107,'Cabeza de Lomo - corte premium','Corte entero',2,NULL,'kg',37000.00,13.600,1,'2026-08-31 23:51:56','2026-09-01 00:39:15'),(108,'Cabeza de Lomo - porción familiar','Corte entero',2,NULL,'kg',42000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(109,'Costilla St. Louis - porción 500 g','Costilla',2,NULL,'kg',31000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(110,'Costilla St. Louis - porción 1 kg','Costilla',2,NULL,'kg',40000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(111,'Costilla St. Louis - corte premium','Costilla',2,NULL,'kg',45000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(112,'Costilla St. Louis - porción familiar','Costilla',2,NULL,'kg',50000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(113,'Costilla Baby Back - porción 500 g','Costilla',2,NULL,'kg',34000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(114,'Costilla Baby Back - porción 1 kg','Costilla',2,NULL,'kg',43000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(115,'Costilla Baby Back - corte premium','Costilla',2,NULL,'kg',48000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(116,'Costilla Baby Back - porción familiar','Costilla',2,NULL,'kg',53000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(117,'Secreto de Cerdo - porción 500 g','Filete',2,NULL,'kg',29000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(118,'Secreto de Cerdo - porción 1 kg','Filete',2,NULL,'kg',38000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(119,'Secreto de Cerdo - corte premium','Filete',2,NULL,'kg',43000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(120,'Secreto de Cerdo - porción familiar','Filete',2,NULL,'kg',48000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(121,'Presa de Cerdo - porción 500 g','Filete',2,NULL,'kg',27000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(122,'Presa de Cerdo - porción 1 kg','Filete',2,NULL,'kg',36000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(123,'Presa de Cerdo - corte premium','Filete',2,NULL,'kg',41000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(124,'Presa de Cerdo - porción familiar','Filete',2,NULL,'kg',46000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(125,'Lagarto de Cerdo - porción 500 g','Tiras',2,NULL,'kg',21000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(126,'Lagarto de Cerdo - porción 1 kg','Tiras',2,NULL,'kg',30000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(127,'Lagarto de Cerdo - corte premium','Tiras',2,NULL,'kg',35000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(128,'Lagarto de Cerdo - porción familiar','Tiras',2,NULL,'kg',40000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(129,'Papada de Cerdo - porción 500 g','Bloque',2,NULL,'kg',18000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(130,'Papada de Cerdo - porción 1 kg','Bloque',2,NULL,'kg',27000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(131,'Papada de Cerdo - corte premium','Bloque',2,NULL,'kg',32000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(132,'Papada de Cerdo - porción familiar','Bloque',2,NULL,'kg',37000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(133,'Manitas de Cerdo - porción 500 g','Con hueso',2,NULL,'kg',12000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(134,'Manitas de Cerdo - porción 1 kg','Con hueso',2,NULL,'kg',21000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(135,'Manitas de Cerdo - corte premium','Con hueso',2,NULL,'kg',26000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(136,'Manitas de Cerdo - porción familiar','Con hueso',2,NULL,'kg',31000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(137,'Espaldilla de Cerdo - porción 500 g','Corte entero',2,NULL,'kg',22000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(138,'Espaldilla de Cerdo - porción 1 kg','Corte entero',2,NULL,'kg',31000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(139,'Espaldilla de Cerdo - corte premium','Corte entero',2,NULL,'kg',36000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(140,'Espaldilla de Cerdo - porción familiar','Corte entero',2,NULL,'kg',41000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(141,'Suprema de Pollo - porción 500 g','Filete',3,NULL,'kg',19000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(142,'Suprema de Pollo - porción 1 kg','Filete',3,NULL,'kg',28000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(143,'Suprema de Pollo - corte premium','Filete',3,NULL,'kg',33000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(144,'Suprema de Pollo - porción familiar','Filete',3,NULL,'kg',38000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(145,'Pernil de Pollo - porción 500 g','Presa',3,NULL,'kg',13000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(146,'Pernil de Pollo - porción 1 kg','Presa',3,NULL,'kg',22000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(147,'Pernil de Pollo - corte premium','Presa',3,NULL,'kg',27000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(148,'Pernil de Pollo - porción familiar','Presa',3,NULL,'kg',32000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(149,'Colombina de Pollo - porción 500 g','Presa',3,NULL,'kg',12500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(150,'Colombina de Pollo - porción 1 kg','Presa',3,NULL,'kg',21500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(151,'Colombina de Pollo - corte premium','Presa',3,NULL,'kg',26500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(152,'Colombina de Pollo - porción familiar','Presa',3,NULL,'kg',31500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(153,'Cuarto Trasero - porción 500 g','Presa',3,NULL,'kg',14000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(154,'Cuarto Trasero - porción 1 kg','Presa',3,NULL,'kg',23000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(155,'Cuarto Trasero - corte premium','Presa',3,NULL,'kg',28000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(156,'Cuarto Trasero - porción familiar','Presa',3,NULL,'kg',33000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(157,'Cuarto Delantero - porción 500 g','Presa',3,NULL,'kg',13500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(158,'Cuarto Delantero - porción 1 kg','Presa',3,NULL,'kg',22500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(159,'Cuarto Delantero - corte premium','Presa',3,NULL,'kg',27500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(160,'Cuarto Delantero - porción familiar','Presa',3,NULL,'kg',32500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(161,'Alas BBQ - porción 500 g','Alitas',3,NULL,'kg',17000.00,23.200,1,'2026-08-31 23:51:56','2026-09-01 00:00:31'),(162,'Alas BBQ - porción 1 kg','Alitas',3,NULL,'kg',26000.00,17.500,1,'2026-08-31 23:51:56','2026-08-31 23:59:23'),(163,'Alas BBQ - corte premium','Alitas',3,NULL,'kg',31000.00,12.850,1,'2026-08-31 23:51:56','2026-09-01 00:36:16'),(164,'Alas BBQ - porción familiar','Alitas',3,NULL,'kg',36000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(165,'Pechuga Mariposa - porción 500 g','Filete',3,NULL,'kg',20500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(166,'Pechuga Mariposa - porción 1 kg','Filete',3,NULL,'kg',29500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(167,'Pechuga Mariposa - corte premium','Filete',3,NULL,'kg',34500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(168,'Pechuga Mariposa - porción familiar','Filete',3,NULL,'kg',39500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(169,'Filete Tender - porción 500 g','Tiras',3,NULL,'kg',21500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(170,'Filete Tender - porción 1 kg','Tiras',3,NULL,'kg',30500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(171,'Filete Tender - corte premium','Tiras',3,NULL,'kg',35500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(172,'Filete Tender - porción familiar','Tiras',3,NULL,'kg',40500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(173,'Filete de Contramuslo - porción 500 g','Filete',3,NULL,'kg',16500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(174,'Filete de Contramuslo - porción 1 kg','Filete',3,NULL,'kg',25500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(175,'Filete de Contramuslo - corte premium','Filete',3,NULL,'kg',30500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(176,'Filete de Contramuslo - porción familiar','Filete',3,NULL,'kg',35500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(177,'Cuellos de Pollo - porción 500 g','Presa',3,NULL,'kg',5500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(178,'Cuellos de Pollo - porción 1 kg','Presa',3,NULL,'kg',14500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(179,'Cuellos de Pollo - corte premium','Presa',3,NULL,'kg',19500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(180,'Cuellos de Pollo - porción familiar','Presa',3,NULL,'kg',24500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(181,'Atún Fresco - porción 500 g','Filete',4,NULL,'kg',42000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(182,'Atún Fresco - porción 1 kg','Filete',4,NULL,'kg',51000.00,17.300,1,'2026-08-31 23:51:56','2026-09-01 00:39:15'),(183,'Atún Fresco - corte premium','Filete',4,NULL,'kg',56000.00,13.600,1,'2026-08-31 23:51:56','2026-09-01 00:39:15'),(184,'Atún Fresco - porción familiar','Filete',4,NULL,'kg',61000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(185,'Corvina - porción 500 g','Filete',4,NULL,'kg',35000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(186,'Corvina - porción 1 kg','Filete',4,NULL,'kg',44000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(187,'Corvina - corte premium','Filete',4,NULL,'kg',49000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(188,'Corvina - porción familiar','Filete',4,NULL,'kg',54000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(189,'Pargo Rojo - porción 500 g','Entero',4,NULL,'kg',33000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(190,'Pargo Rojo - porción 1 kg','Entero',4,NULL,'kg',42000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(191,'Pargo Rojo - corte premium','Entero',4,NULL,'kg',47000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(192,'Pargo Rojo - porción familiar','Entero',4,NULL,'kg',52000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(193,'Mero - porción 500 g','Filete',4,NULL,'kg',44000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(194,'Mero - porción 1 kg','Filete',4,NULL,'kg',53000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(195,'Mero - corte premium','Filete',4,NULL,'kg',58000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(196,'Mero - porción familiar','Filete',4,NULL,'kg',63000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(197,'Lenguado - porción 500 g','Filete',4,NULL,'kg',36000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(198,'Lenguado - porción 1 kg','Filete',4,NULL,'kg',45000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(199,'Lenguado - corte premium','Filete',4,NULL,'kg',50000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(200,'Lenguado - porción familiar','Filete',4,NULL,'kg',55000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(201,'Bacalao - porción 500 g','Lomo',4,NULL,'kg',48000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(202,'Bacalao - porción 1 kg','Lomo',4,NULL,'kg',57000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(203,'Bacalao - corte premium','Lomo',4,NULL,'kg',62000.00,13.400,1,'2026-08-31 23:51:56','2026-08-31 23:55:45'),(204,'Bacalao - porción familiar','Lomo',4,NULL,'kg',67000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(205,'Pulpo - porción 500 g','Tentáculos',4,NULL,'kg',52000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(206,'Pulpo - porción 1 kg','Tentáculos',4,NULL,'kg',61000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(207,'Pulpo - corte premium','Tentáculos',4,NULL,'kg',66000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(208,'Pulpo - porción familiar','Tentáculos',4,NULL,'kg',71000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(209,'Calamar Entero - porción 500 g','Entero',4,NULL,'kg',29000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(210,'Calamar Entero - porción 1 kg','Entero',4,NULL,'kg',38000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(211,'Calamar Entero - corte premium','Entero',4,NULL,'kg',43000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(212,'Calamar Entero - porción familiar','Entero',4,NULL,'kg',48000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(213,'Mejillones - porción 500 g','Con concha',4,NULL,'kg',26000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(214,'Mejillones - porción 1 kg','Con concha',4,NULL,'kg',35000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(215,'Mejillones - corte premium','Con concha',4,NULL,'kg',40000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(216,'Mejillones - porción familiar','Con concha',4,NULL,'kg',45000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(217,'Vieiras - porción 500 g','Limpias',4,NULL,'kg',58000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(218,'Vieiras - porción 1 kg','Limpias',4,NULL,'kg',67000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(219,'Vieiras - corte premium','Limpias',4,NULL,'kg',72000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(220,'Vieiras - porción familiar','Limpias',4,NULL,'kg',77000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(221,'Hígado de Cerdo - porción 500 g','Víscera limpia',5,NULL,'kg',9000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(222,'Hígado de Cerdo - porción 1 kg','Víscera limpia',5,NULL,'kg',18000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(223,'Hígado de Cerdo - corte premium','Víscera limpia',5,NULL,'kg',23000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(224,'Hígado de Cerdo - porción familiar','Víscera limpia',5,NULL,'kg',28000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(225,'Riñón de Cerdo - porción 500 g','Víscera limpia',5,NULL,'kg',10500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(226,'Riñón de Cerdo - porción 1 kg','Víscera limpia',5,NULL,'kg',19500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(227,'Riñón de Cerdo - corte premium','Víscera limpia',5,NULL,'kg',24500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(228,'Riñón de Cerdo - porción familiar','Víscera limpia',5,NULL,'kg',29500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(229,'Corazón de Cerdo - porción 500 g','Víscera limpia',5,NULL,'kg',11500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(230,'Corazón de Cerdo - porción 1 kg','Víscera limpia',5,NULL,'kg',20500.00,17.140,1,'2026-08-31 23:51:56','2026-08-31 23:59:23'),(231,'Corazón de Cerdo - corte premium','Víscera limpia',5,NULL,'kg',25500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(232,'Corazón de Cerdo - porción familiar','Víscera limpia',5,NULL,'kg',30500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(233,'Lengua de Cerdo - porción 500 g','Víscera limpia',5,NULL,'kg',14500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(234,'Lengua de Cerdo - porción 1 kg','Víscera limpia',5,NULL,'kg',23500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(235,'Lengua de Cerdo - corte premium','Víscera limpia',5,NULL,'kg',28500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(236,'Lengua de Cerdo - porción familiar','Víscera limpia',5,NULL,'kg',33500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(237,'Pajarilla de Res - porción 500 g','Víscera limpia',5,NULL,'kg',9000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(238,'Pajarilla de Res - porción 1 kg','Víscera limpia',5,NULL,'kg',18000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(239,'Pajarilla de Res - corte premium','Víscera limpia',5,NULL,'kg',23000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(240,'Pajarilla de Res - porción familiar','Víscera limpia',5,NULL,'kg',28000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(241,'Chunchullo de Res - porción 500 g','Intestino limpio',5,NULL,'kg',17000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(242,'Chunchullo de Res - porción 1 kg','Intestino limpio',5,NULL,'kg',26000.00,16.650,1,'2026-08-31 23:51:56','2026-09-01 00:39:15'),(243,'Chunchullo de Res - corte premium','Intestino limpio',5,NULL,'kg',31000.00,13.600,1,'2026-08-31 23:51:56','2026-09-01 00:39:15'),(244,'Chunchullo de Res - porción familiar','Intestino limpio',5,NULL,'kg',36000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(245,'Tripa para Chorizo - porción 500 g','Intestino limpio',5,NULL,'kg',13000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(246,'Tripa para Chorizo - porción 1 kg','Intestino limpio',5,NULL,'kg',22000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(247,'Tripa para Chorizo - corte premium','Intestino limpio',5,NULL,'kg',27000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(248,'Tripa para Chorizo - porción familiar','Intestino limpio',5,NULL,'kg',32000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(249,'Molleja de Res - porción 500 g','Víscera limpia',5,NULL,'kg',15500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(250,'Molleja de Res - porción 1 kg','Víscera limpia',5,NULL,'kg',24500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(251,'Molleja de Res - corte premium','Víscera limpia',5,NULL,'kg',29500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(252,'Molleja de Res - porción familiar','Víscera limpia',5,NULL,'kg',34500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(253,'Intestino de Cerdo - porción 500 g','Intestino limpio',5,NULL,'kg',12000.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(254,'Intestino de Cerdo - porción 1 kg','Intestino limpio',5,NULL,'kg',21000.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(255,'Intestino de Cerdo - corte premium','Intestino limpio',5,NULL,'kg',26000.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(256,'Intestino de Cerdo - porción familiar','Intestino limpio',5,NULL,'kg',31000.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(257,'Pulmón de Cerdo - porción 500 g','Víscera limpia',5,NULL,'kg',8500.00,24.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(258,'Pulmón de Cerdo - porción 1 kg','Víscera limpia',5,NULL,'kg',17500.00,18.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(259,'Pulmón de Cerdo - corte premium','Víscera limpia',5,NULL,'kg',22500.00,14.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(260,'Pulmón de Cerdo - porción familiar','Víscera limpia',5,NULL,'kg',27500.00,20.000,1,'2026-08-31 23:51:56','2026-08-31 23:51:56'),(316,'prueba','prueba',2,NULL,'kg',13000.00,30.000,1,'2026-09-01 00:07:53','2026-09-01 00:07:53');

DROP TABLE IF EXISTS `ventas`;
CREATE TABLE `ventas` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `administrador_id` int(10) unsigned DEFAULT NULL,
  `cliente_nombre` varchar(100) NOT NULL DEFAULT 'Consumidor final',
  `metodo_pago` enum('efectivo','tarjeta','transferencia') NOT NULL DEFAULT 'efectivo',
  `monto_recibido` decimal(10,2) NOT NULL DEFAULT 0.00,
  `cambio` decimal(10,2) NOT NULL DEFAULT 0.00,
  `fecha` timestamp NOT NULL DEFAULT current_timestamp(),
  `total` decimal(10,2) NOT NULL DEFAULT 0.00,
  `estado` enum('pendiente','completada','cancelada') NOT NULL DEFAULT 'pendiente',
  PRIMARY KEY (`id`),
  KEY `fk_venta_administrador` (`administrador_id`),
  CONSTRAINT `fk_venta_administrador` FOREIGN KEY (`administrador_id`) REFERENCES `administradores` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_ventas_monto_recibido_nonnegative` CHECK (`monto_recibido` >= 0),
  CONSTRAINT `chk_ventas_cambio_nonnegative` CHECK (`cambio` >= 0),
  CONSTRAINT `chk_ventas_total_nonnegative` CHECK (`total` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `ventas` VALUES (1,1,'ismael','tarjeta',108553.00,0.00,'2026-08-31 23:55:45',108553.00,'completada'),(2,1,'Consumidor final','efectivo',57100.00,970.00,'2026-08-31 23:59:23',56130.00,'completada'),(3,1,'ismael','efectivo',15000.00,1400.00,'2026-09-01 00:00:31',13600.00,'completada'),(4,1,'ismael','efectivo',300000.00,41000.00,'2026-09-01 00:01:47',259000.00,'completada'),(5,1,'ismael','efectivo',20000.00,0.00,'2026-09-01 00:33:48',20000.00,'completada'),(6,1,'ismael','tarjeta',79350.00,0.00,'2026-09-01 00:36:16',79350.00,'completada'),(7,1,'Consumidor final','transferencia',139100.00,0.00,'2026-09-01 00:39:15',139100.00,'completada'),(8,1,'ismael','efectivo',29800.00,3800.00,'2026-09-01 18:44:44',26000.00,'completada'),(9,1,'maria','efectivo',15000.00,3000.00,'2026-09-01 18:47:40',12000.00,'completada');

CREATE TABLE IF NOT EXISTS `tiendas` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(120) NOT NULL,
  `slug` varchar(140) NOT NULL,
  `eslogan` varchar(160) DEFAULT NULL,
  `descripcion` varchar(500) DEFAULT NULL,
  `telefono` varchar(32) DEFAULT NULL,
  `correo_contacto` varchar(254) DEFAULT NULL,
  `direccion` varchar(200) DEFAULT NULL,
  `ciudad` varchar(100) DEFAULT NULL,
  `departamento` varchar(100) DEFAULT NULL,
  `localidad` varchar(100) DEFAULT NULL,
  `horarios_aproximados` tinyint(1) NOT NULL DEFAULT 0,
  `pais` varchar(80) NOT NULL DEFAULT 'Colombia',
  `latitud` decimal(9,6) DEFAULT NULL,
  `longitud` decimal(9,6) DEFAULT NULL,
  `logo_url` varchar(500) DEFAULT NULL,
  `banner_url` varchar(500) DEFAULT NULL,
  `estado` enum('activa','suspendida') NOT NULL DEFAULT 'activa',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tiendas_slug` (`slug`),
  KEY `idx_tiendas_estado_ubicacion` (`estado`,`departamento`,`ciudad`),
  CONSTRAINT `chk_tiendas_latitud` CHECK (`latitud` IS NULL OR `latitud` BETWEEN -90 AND 90),
  CONSTRAINT `chk_tiendas_longitud` CHECK (`longitud` IS NULL OR `longitud` BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `tiendas` (`id`,`nombre`,`slug`,`descripcion`,`estado`)
VALUES (1,'Districarnes IMO','districarnes-imo','Carnicería y catálogo de carnes frescas.','activa');

-- Directorio inicial de carnicerias de Bogota (300 registros).
INSERT INTO tiendas
    (nombre, slug, direccion, ciudad, departamento, localidad, estado)
VALUES
    ('Carnes Finas Guadalupe', 'bogota-usaquen-01', 'Cra. 49 # 130-57 (Prado Veraniego / Alcalá)', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Sarmicarnes', 'bogota-usaquen-02', 'Cra. 49 # 131A-26', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Carnes y Vinos Bogotá', 'bogota-usaquen-03', 'Cra. 6 # 119B-57 (Usaquén Centro)', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Veleñita Supermercado de Carnes', 'bogota-usaquen-04', 'Cra. 7 # 180-75, Módulo 6 Local 01 (Codabas)', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('La Carnicerie (Planta / Despachos)', 'bogota-usaquen-05', 'Cra. 7 # 180-75, Módulo 6 Local 34 (Codabas)', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Frutas Verduras y Carnes La Verde', 'bogota-usaquen-06', 'Cra. 7 # 180-75, Módulo 5 Local 20 (Codabas)', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Carnes Finas Caquetá Real', 'bogota-usaquen-07', 'Calle 181C # 11-29 Local 1', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Raza Carnes (Sede Belmira)', 'bogota-usaquen-08', 'Cra. 7A # 140-44', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Raza Carnes (Sede Santa Bárbara)', 'bogota-usaquen-09', 'Cra. 20 # 124-47', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Raza Carnes (Sede San Patricio)', 'bogota-usaquen-10', 'Calle 106 # 14B-50', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Carnes La Suiza', 'bogota-usaquen-11', 'Calle 163A # 8A-61 (San Cristóbal Norte)', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Merketodo J y A', 'bogota-usaquen-12', 'Calle 172A # 20A-10', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Carnes Santo Cristo Bogotá', 'bogota-usaquen-13', 'Av. 15 # 140-14 (Cedritos)', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Los Carnales Premium', 'bogota-usaquen-14', 'Calle 165 # 13-39', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Carnes Pabellón Ganadero', 'bogota-usaquen-15', 'Calle 127A # 5A-61', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('La Carnicería (Calle 156)', 'bogota-usaquen-16', 'Calle 156 # 7D-58', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Carnes Páez Santamaría', 'bogota-usaquen-17', 'Cra. 14B # 160-21', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('La Casa de la Carne en Colombia', 'bogota-usaquen-18', 'Calle 163 # 8D-05', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('Frigonorte S.A.S. (Cedritos / Toberín)', 'bogota-usaquen-19', 'Calle 166 # 16C-28', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),
    ('40 Libras Meat And Market', 'bogota-usaquen-20', 'Cra. 17A # 119A-90', 'Bogotá', 'Bogotá D.C.', 'Usaquén', 'activa'),

    ('La Boutique de las Carnes (Sede Suba)', 'bogota-suba-01', 'Calle 140B # 100-63', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnes Finas El Imperio', 'bogota-suba-02', 'Calle 151 # 109A-54 (Tibabuyes / Lombardía)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnes La Excelencia', 'bogota-suba-03', 'Cra. 91 # 145-14 (Suba Centro)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Club Ganadero', 'bogota-suba-04', 'Calle 163 # 72-90 Int. 3', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnes El Maute Rojo', 'bogota-suba-05', 'Diagonal 108 # 50-53 Local 6', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnes Finas La Estación', 'bogota-suba-06', 'Cra. 55A # 168A-51 (Britalia)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Surticarnes Finas El Sinú', 'bogota-suba-07', 'Cra. 48 # 168A-22 (Granada Norte)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('La Boutique de las Carnes (Sede Niza)', 'bogota-suba-08', 'Av. Suba # 125-40 (Sector Niza)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnes y Cortes La 145', 'bogota-suba-09', 'Calle 145 # 94B-18 (Suba Compartir)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Frigocarnes El Novillo de Oro', 'bogota-suba-10', 'Cra. 104 # 148-30 (Toscana)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Distribuidora de Carnes Villa Elisa', 'bogota-suba-11', 'Calle 132D # 94-15 (Villa Elisa)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnicería El Punto del Sabor', 'bogota-suba-12', 'Cra. 92 # 146C-20 (Suba Centro)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Surticarnes Aures', 'bogota-suba-13', 'Calle 130 # 104-12 (Aures II)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnes Finas Rincón de Suba', 'bogota-suba-14', 'Cra. 91 # 128B-35 (El Rincón)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Districarnes Tibabuyes', 'bogota-suba-15', 'Calle 139 # 118-24 (Tibabuyes Universal)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnicería La Primavera Suba', 'bogota-suba-16', 'Cra. 58 # 137-20 (Colina Campestre)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnes Selectas Prado', 'bogota-suba-17', 'Calle 129 # 52A-14 (Prado Veraniego Sur)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Expocarnes La Campiña', 'bogota-suba-18', 'Calle 146 # 92-45 (La Campiña)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Carnicería San Pedro de Suba', 'bogota-suba-19', 'Cra. 111A # 144-10 (San Pedro)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),
    ('Frigorífico Los Llanos Suba', 'bogota-suba-20', 'Calle 139 # 102-32 (Villa María)', 'Bogotá', 'Bogotá D.C.', 'Suba', 'activa'),

    ('Expocarnes J T', 'bogota-engativa-01', 'Calle 75 # 100-04 (Garcés Navas)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carnes Famá', 'bogota-engativa-02', 'Calle 67A # 73A-47 (Boyacá Real)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carnes Los Sauces S.A.', 'bogota-engativa-03', 'Av. Boyacá # 54-06 (Normandía)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Central de Carnes', 'bogota-engativa-04', 'Calle 77 # 69B-85 (Las Ferias)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Los Andes Salsamentaria y Carnes Finas', 'bogota-engativa-05', 'Av. Cra. 70 # 72A-42 (Bonanza / Ferias)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carnicería Distribuidora de Carnes El Trébol', 'bogota-engativa-06', 'Calle 68 # 69I-21', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carnes Finas Las Ferias', 'bogota-engativa-07', 'Cra. 69B # 73-15 (Las Ferias)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carnicería Almenta Las Ferias', 'bogota-engativa-08', 'Calle 72 # 69H-32', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('CAI Las Ferias (Expendio de Carnes)', 'bogota-engativa-09', 'Calle 72 # 69K-00 (La Estrada)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carnes Willis', 'bogota-engativa-10', 'Sector Quirigua / Calle 80', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carnes La Fontana', 'bogota-engativa-11', 'Calle 75A # 94-08 (París Gaitán)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carpin''z Ltda.', 'bogota-engativa-12', 'Cra. 87A # 87-21 (Los Cerezos)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Surticarnes Ltda.', 'bogota-engativa-13', 'Calle 74 Bis # 85-15 (Santa Helenita)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Chorizos y Embutidos Santarrosanos', 'bogota-engativa-14', 'Cra. 69P # 69-98 (La Estrada)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Lomos y Lomos Express', 'bogota-engativa-15', 'Cra. 100B # 77C-29 (Garcés Navas)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carnes Frigoarrayanes', 'bogota-engativa-16', 'Cra. 69B # 70-48 (La Estrada)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Boutique de las Carnes (Bochica)', 'bogota-engativa-17', 'Cra. 103D # 86-59 (Bochica)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('La Suprema Finas Carnes', 'bogota-engativa-18', 'Cra. 95 # 67B-33 (Florida Blanca)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Distribuidora de Carnes Álamos', 'bogota-engativa-19', 'Calle 70 # 96-18 (Álamos Norte)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),
    ('Carnicería El Buen Corte Minuto', 'bogota-engativa-20', 'Transversal 73A # 81-25 (Minuto de Dios)', 'Bogotá', 'Bogotá D.C.', 'Engativá', 'activa'),

    ('Meats Carnicería', 'bogota-chapinero-01', 'Cra. 11 # 95-50 (Chicó Norte)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Districarnes Marly', 'bogota-chapinero-02', 'Calle 50 # 13-22 (Marly)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Raza Carnes (Sede Virrey)', 'bogota-chapinero-03', 'Cra. 15 # 86-39 (El Virrey)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Raza Carnes (Sede Rosales)', 'bogota-chapinero-04', 'Calle 69A # 4-44 (Los Rosales)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('La Nacional Carnicería (Sede Cabrera)', 'bogota-chapinero-05', 'Cra. 11 # 86-60 (La Cabrera)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('La Nacional Carnicería (Sede Emaús)', 'bogota-chapinero-06', 'Calle 69 # 5-35 (Emaús / Zona G)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Orinoco Green Beef', 'bogota-chapinero-07', 'Av. Calle 80 # 11-65 (El Espartillal)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Carnes Finas Av. 15 / Carnes de la 82', 'bogota-chapinero-08', 'Calle 82 # 14A-20 (Zona Rosa)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Carnes La 63', 'bogota-chapinero-09', 'Av. Calle 63 # 7-46 (Chapinero Norte)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Frigonorte S.A.S. (Sede Calle 90)', 'bogota-chapinero-10', 'Calle 90 # 17-58 (Chicó)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Frigonorte S.A.S. (Sede Calle 102)', 'bogota-chapinero-11', 'Av. 15 # 102-59 (Chicó Navarra)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('La Boutique de las Carnes (Sede Calle 97)', 'bogota-chapinero-12', 'Calle 97 # 11-30 (Chicó)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Carnicería Quinta Camacho', 'bogota-chapinero-13', 'Calle 70 # 10A-24 (Quinta Camacho)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Expocarnes Chapinero Central', 'bogota-chapinero-14', 'Cra. 13 # 57-40 (Chapinero Central)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Carnes Selectas Pardo Rubio', 'bogota-chapinero-15', 'Calle 47 # 7-28 (Pardo Rubio)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Districarnes El Lago', 'bogota-chapinero-16', 'Cra. 15 # 76-45 (El Lago)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Carnicería San Luis Alto', 'bogota-chapinero-17', 'Cra. 4 Este # 98-15 (San Luis)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Cortes Finos La 53', 'bogota-chapinero-18', 'Calle 53 # 9-18 (Chapinero)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Frigocarnes Granada', 'bogota-chapinero-19', 'Cra. 7 # 65-12 (Granada)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),
    ('Carnicería Sucre', 'bogota-chapinero-20', 'Calle 45 # 9-34 (Sucre)', 'Bogotá', 'Bogotá D.C.', 'Chapinero', 'activa'),

    ('Carnes La 94', 'bogota-barrios-unidos-01', 'Cra. 58 # 94-15 (Rionegro)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('San Felipe Carnicero', 'bogota-barrios-unidos-02', 'Calle 94A # 57-30 (Rionegro)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Carnicería Los Andes', 'bogota-barrios-unidos-03', 'Calle 97 # 47-20 (La Castellana)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Los Arrayanes Distribuidora de Carnes', 'bogota-barrios-unidos-04', 'Calle 72 # 27B-40 (Alcázares)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Corabasticos', 'bogota-barrios-unidos-05', 'Cra. 65 # 75-82 (San Fernando)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Col Carnes San Miguel La 77', 'bogota-barrios-unidos-06', 'Calle 77 # 56-18 (San Miguel)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Carnes La 63 (Sede La Esperanza)', 'bogota-barrios-unidos-07', 'Av. Calle 63 # 16A-44 (La Esperanza)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Carnes Barón', 'bogota-barrios-unidos-08', 'Cra. 28 # 63F-33 (La Paz)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Carnicería 12 de Octubre', 'bogota-barrios-unidos-09', 'Calle 75 # 52-14 (Doce de Octubre)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Distribuidora de Carnes Siete de Agosto', 'bogota-barrios-unidos-10', 'Calle 66 # 24-35 (Siete de Agosto)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Frigocarnes El Novillo Siete de Agosto', 'bogota-barrios-unidos-11', 'Cra. 24 # 65-20 (Siete de Agosto)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Carnes Finas Muequetá', 'bogota-barrios-unidos-12', 'Calle 64 # 21-15 (Muequetá)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Expocarnes Quinta Mutis', 'bogota-barrios-unidos-13', 'Calle 63C # 28A-40 (Quinta Mutis)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Carnicería Benjamín Herrera', 'bogota-barrios-unidos-14', 'Cra. 27 # 63B-18 (Benjamín Herrera)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Districarnes Rafael Uribe', 'bogota-barrios-unidos-15', 'Calle 67 # 22-45 (Rafael Uribe)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Carnes y Cortes Polo Club', 'bogota-barrios-unidos-16', 'Calle 83 # 23-12 (Polo Club)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Carnicería Santa Sofía', 'bogota-barrios-unidos-17', 'Calle 78 # 28B-30 (Santa Sofía)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Surticarnes Juan XXIII', 'bogota-barrios-unidos-18', 'Cra. 20 # 67-14 (Juan XXIII)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Frigorífico San Fernando', 'bogota-barrios-unidos-19', 'Calle 72 # 57-25 (San Fernando)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),
    ('Carnes Selectas Modelo Norte', 'bogota-barrios-unidos-20', 'Calle 68 # 54-19 (Modelo Norte)', 'Bogotá', 'Bogotá D.C.', 'Barrios Unidos', 'activa'),

    ('Fontibón Cárnicos', 'bogota-fontibon-01', 'Cra. 106 # 15A-25 (Zona Franca)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Punto Cárnico Angus Fontibón', 'bogota-fontibon-02', 'Cra. 100 # 23-64 (Fontibón Centro)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Frigocarnes El Barcino JL', 'bogota-fontibon-03', 'Calle 18 # 99-35 (Fontibón Centro)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Carnes Finas La Cabaña', 'bogota-fontibon-04', 'Cra. 99 # 17A-40 (Fontibón Centro)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Distribuidora de Carnes El Novillo Fontibón', 'bogota-fontibon-05', 'Calle 22 # 103-18 (Versalles)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Carnicería La Esperanza Modelia', 'bogota-fontibon-06', 'Cra. 82 # 23G-14 (Modelia)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Cortes Selectos Hayuelos', 'bogota-fontibon-07', 'Calle 20 # 82-52 (Sector Hayuelos)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Surticarnes Villemar', 'bogota-fontibon-08', 'Cra. 96B # 20B-15 (Villemar)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Expocarnes Capellanía', 'bogota-fontibon-09', 'Calle 23G # 85B-20 (Capellanía)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Carnes y Embutidos La 17', 'bogota-fontibon-10', 'Calle 17 # 101-12 (Atahualpa)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Frigorífico El Llano Fontibón', 'bogota-fontibon-11', 'Cra. 104 # 21-30 (El Carmen)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Carnicería San Pablo', 'bogota-fontibon-12', 'Calle 17A # 116-24 (San Pablo Jericó)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Districarnes La Laguna', 'bogota-fontibon-13', 'Cra. 108 # 16H-19 (La Laguna)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Carnes Finas El Poblado', 'bogota-fontibon-14', 'Calle 22F # 112-10 (El Poblado)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Carnicería Santa Cecilia', 'bogota-fontibon-15', 'Cra. 81B # 24B-35 (Santa Cecilia)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Surticarnes El Tintal Norte', 'bogota-fontibon-16', 'Calle 16F # 96G-14 (Brisas Aldea)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Carnes La Suprema de Occidente', 'bogota-fontibon-17', 'Cra. 100 # 19-45 (Fontibón Centro)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Punto del Corte Salitre', 'bogota-fontibon-18', 'Av. Esperanza # 68B-90 (Ciudad Salitre Occidental)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Carnicería Kasandra', 'bogota-fontibon-19', 'Calle 24 # 96F-22 (Kasandra)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),
    ('Distribuidora de Carnes Los Alpes', 'bogota-fontibon-20', 'Cra. 114 # 15C-18 (El Recodo)', 'Bogotá', 'Bogotá D.C.', 'Fontibón', 'activa'),

    ('La Carnicería', 'bogota-kennedy-01', 'Calle 42B Sur # 84-15 (Patio Bonito)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Frigorífico Guadalupe (Punto de Venta Principal)', 'bogota-kennedy-02', 'Autopista Sur # 66-78 (Guadalupe)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Distribuidora de Carnes de Cerdo Yogi', 'bogota-kennedy-03', 'Calle 8 # 78-55 (Castilla)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Carnes Finas Kennedy Central', 'bogota-kennedy-04', 'Calle 36 Sur # 78K-19 (Kennedy Central)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Expocarnes Timiza', 'bogota-kennedy-05', 'Calle 40B Sur # 72M-24 (Timiza)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Surticarnes Carvajal', 'bogota-kennedy-06', 'Calle 35 Sur # 69-15 (Carvajal)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Frigocarnes Mandalay', 'bogota-kennedy-07', 'Calle 6 # 72C-30 (Mandalay)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Carnes Selectas Banderas', 'bogota-kennedy-08', 'Av. Primera de Mayo # 71D-18 (Banderas)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Distribuidora de Carnes Corabastos (Bodega Cárnicos)', 'bogota-kennedy-09', 'Av. Carrera 80 # 2-51 Sur (Corabastos)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Carnicería El Buen Corte Castilla', 'bogota-kennedy-10', 'Cra. 78 # 8B-40 (Castilla)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Carnes Finas Tintal', 'bogota-kennedy-11', 'Calle 6D # 94A-15 (El Tintal)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Surticarnes Patio Bonito', 'bogota-kennedy-12', 'Calle 38 Sur # 87D-22 (Patio Bonito)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Carnicería Las Delicias', 'bogota-kennedy-13', 'Calle 45 Sur # 72A-10 (Las Delicias)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Frigocarnes Provivienda', 'bogota-kennedy-14', 'Cra. 71D # 26-34 Sur (Provivienda Oriental)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Carnes y Cortes Alquería', 'bogota-kennedy-15', 'Cra. 68 # 39F-12 Sur (La Alquería)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Expocarnes Marsella', 'bogota-kennedy-16', 'Calle 9 # 69B-25 (Marsella)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Carnicería Gran Britalia', 'bogota-kennedy-17', 'Calle 46 Sur # 80-18 (Gran Britalia)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Distribuidora de Carnes El Tejar', 'bogota-kennedy-18', 'Calle 26 Sur # 52C-30 (El Tejar / Alcalá)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Carnes Finas Casablanca', 'bogota-kennedy-19', 'Calle 43 Sur # 78G-14 (Casablanca)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),
    ('Surticarnes Roma', 'bogota-kennedy-20', 'Calle 54 Sur # 79D-20 (Roma)', 'Bogotá', 'Bogotá D.C.', 'Kennedy', 'activa'),

    ('Carnes Finas Cundinamarca', 'bogota-puente-aranda-01', 'Calle 19B # 34-43 (Cundinamarca)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Distribuidora de Carnes Ariel Herrera', 'bogota-puente-aranda-02', 'Calle 19B # 34-80 (Cundinamarca)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Frigocarnes Galán', 'bogota-puente-aranda-03', 'Calle 3 # 56-18 (Galán)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Carnicería San Rafael', 'bogota-puente-aranda-04', 'Cra. 53 # 4D-25 (San Rafael)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Surticarnes La Camelia', 'bogota-puente-aranda-05', 'Calle 2 Sur # 50D-14 (La Camelia)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Expocarnes Ciudad Montes', 'bogota-puente-aranda-06', 'Calle 10 Sur # 38A-20 (Ciudad Montes)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Carnes Finas Santa Matilde', 'bogota-puente-aranda-07', 'Calle 8 Sur # 34B-15 (Santa Matilde)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Distribuidora de Carnes Muzú', 'bogota-puente-aranda-08', 'Cra. 52A # 37-18 Sur (Muzú)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Carnicería El Sol', 'bogota-puente-aranda-09', 'Calle 4 # 41-30 (El Sol)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Frigocarnes Primavera Occidental', 'bogota-puente-aranda-10', 'Calle 5A # 42-12 (Primavera Occidental)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Carnes Selectas Colón', 'bogota-puente-aranda-11', 'Calle 13 # 53-40 (Colón / Zona Industrial)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Carnicería Trinidad Galán', 'bogota-puente-aranda-12', 'Cra. 60 # 4B-22 (Trinidad Galán)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Surticarnes Los Ejidos', 'bogota-puente-aranda-13', 'Calle 17 # 42A-15 (Los Ejidos)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Carnes Finas Veraguas', 'bogota-puente-aranda-14', 'Calle 4 # 31D-28 (Veraguas Central)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Expocarnes Comuneros', 'bogota-puente-aranda-15', 'Calle 6 # 32-19 (Comuneros)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Carnicería La Pradera', 'bogota-puente-aranda-16', 'Calle 18 Sur # 65A-14 (La Pradera)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Distribuidora de Carnes Torremolinos', 'bogota-puente-aranda-17', 'Cra. 51 # 16-30 Sur (Torremolinos)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Carnes y Cortes San Eusebio', 'bogota-puente-aranda-18', 'Calle 19 Sur # 50-12 (San Eusebio)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Frigorífico Gorgonzola', 'bogota-puente-aranda-19', 'Calle 11 # 37-25 (Gorgonzola)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),
    ('Carnicería Asunción', 'bogota-puente-aranda-20', 'Calle 1D # 33-18 (La Asunción)', 'Bogotá', 'Bogotá D.C.', 'Puente Aranda', 'activa'),

    ('Carnicería Brangus Beef & Steak', 'bogota-teusaquillo-01', 'Cra. 26 # 50-96 (Galerías)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Distribuidora de Carnes El Lomito', 'bogota-teusaquillo-02', 'Calle 41 # 24-73 (La Soledad)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnes Finas Galerías', 'bogota-teusaquillo-03', 'Calle 53 # 25-34 (Galerías)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Surticarnes Campín', 'bogota-teusaquillo-04', 'Calle 57 # 28-18 (El Campín)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnicería Palermo', 'bogota-teusaquillo-05', 'Calle 45 # 17-25 (Palermo)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Expocarnes Nicolás de Federmán', 'bogota-teusaquillo-06', 'Calle 58 # 37-15 (Nicolás de Federmán)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnes Selectas La Esmeralda', 'bogota-teusaquillo-07', 'Calle 44 # 57-20 (La Esmeralda)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Distribuidora de Carnes Quirinal', 'bogota-teusaquillo-08', 'Cra. 52 # 57-14 (Quirinal)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnicería Pablo VI', 'bogota-teusaquillo-09', 'Calle 53 # 54-30 (Pablo VI)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Frigocarnes Quesada', 'bogota-teusaquillo-10', 'Cra. 17 # 51-42 (Quesada)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnes Finas Belalcázar', 'bogota-teusaquillo-11', 'Cra. 28 # 48-19 (Belalcázar)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnicería Alfonso López', 'bogota-teusaquillo-12', 'Calle 50 # 21-15 (Alfonso López)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Cortes Finos Quinta Paredes', 'bogota-teusaquillo-13', 'Calle 24A # 43B-12 (Quinta Paredes)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Surticarnes Acevedo Tejada', 'bogota-teusaquillo-14', 'Cra. 33 # 26-28 (Acevedo Tejada)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnicería Santa Teresita', 'bogota-teusaquillo-15', 'Calle 42 # 15-30 (Santa Teresita)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Distribuidora de Carnes Teusaquillo', 'bogota-teusaquillo-16', 'Calle 34 # 17-14 (Teusaquillo)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnes y Parrilla Salitre Greco', 'bogota-teusaquillo-17', 'Calle 44 # 66A-20 (Salitre El Greco)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnicería Rafael Núñez', 'bogota-teusaquillo-18', 'Calle 44 # 48-15 (Rafael Núñez)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Expocarnes San Luis', 'bogota-teusaquillo-19', 'Calle 60 # 19-24 (San Luis)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),
    ('Carnes Finas Armenia', 'bogota-teusaquillo-20', 'Calle 28 # 15-18 (Armenia)', 'Bogotá', 'Bogotá D.C.', 'Teusaquillo', 'activa'),

    ('Carnes Archivaldo', 'bogota-martires-01', 'Av. Calle 19 # 25-04, Local 81449 (Plaza de Paloquemao)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('El Balcón de las Carnes', 'bogota-martires-02', 'Av. Calle 19 # 25-04, Local 80185 (Plaza de Paloquemao)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('Carnes Finas Paloquemao Sur', 'bogota-martires-03', 'Av. Calle 19 # 25-04, Local 80312 (Plaza de Paloquemao)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('Distribuidora de Carnes La 19', 'bogota-martires-04', 'Calle 19 # 22-40 (Samper Mendoza)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('Frigocarnes Ricaurte', 'bogota-martires-05', 'Calle 10 # 27-18 (Ricaurte)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('Carnicería La Sabana', 'bogota-martires-06', 'Calle 13 # 18-35 (La Sabana)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('Surticarnes Eduardo Santos', 'bogota-martires-07', 'Calle 4A # 18B-20 (Eduardo Santos)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('Expocarnes El Progreso', 'bogota-martires-08', 'Calle 3 # 24-15 (El Progreso)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('Carnes Selectas Santa Isabel', 'bogota-martires-09', 'Calle 1G # 26-30 (Santa Isabel)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('Carnicería Vergel', 'bogota-martires-10', 'Cra. 25 # 1D-18 (El Vergel)', 'Bogotá', 'Bogotá D.C.', 'Los Mártires', 'activa'),
    ('Carnes Finas Las Nieves', 'bogota-santa-fe-01', 'Cra. 7 # 21-45 (Las Nieves)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),
    ('Distribuidora de Carnes La Perseverancia', 'bogota-santa-fe-02', 'Cra. 5 # 30A-30, Local 14 (Plaza La Perseverancia)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),
    ('Carnicería Las Cruces', 'bogota-santa-fe-03', 'Calle 1F # 4-20, Puesto 8 (Plaza Las Cruces)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),
    ('Surticarnes San Bernardo', 'bogota-santa-fe-04', 'Calle 3 # 11-25 (San Bernardo)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),
    ('Expocarnes La Alameda', 'bogota-santa-fe-05', 'Cra. 13 # 23-18 (La Alameda)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),
    ('Carnes y Cortes San Diego', 'bogota-santa-fe-06', 'Cra. 10 # 26-40 (San Diego)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),
    ('Carnicería Lourdes Centro', 'bogota-santa-fe-07', 'Calle 3 # 2-15 (Lourdes)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),
    ('Frigocarnes El Dorado', 'bogota-santa-fe-08', 'Calle 6 # 2 Este-18 (El Dorado)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),
    ('Carnes Finas Veracruz', 'bogota-santa-fe-09', 'Calle 16 # 8-32 (Veracruz)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),
    ('Carnicería Girardot', 'bogota-santa-fe-10', 'Cra. 1 Este # 1B-24 (Girardot)', 'Bogotá', 'Bogotá D.C.', 'Santa Fe', 'activa'),

    ('Carnes Finas San Antonio', 'bogota-bosa-01', 'Cra. 94B # 61 Sur-33 (San Antonio)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Surticarnes Bosa Centro', 'bogota-bosa-02', 'Calle 63 Sur # 80H-15 (Bosa Centro)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Distribuidora de Carnes El Recreo', 'bogota-bosa-03', 'Calle 70 Sur # 95A-24 (El Recreo)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Frigocarnes La Libertad', 'bogota-bosa-04', 'Cra. 88C # 59 Sur-18 (La Libertad)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Carnicería Piamonte', 'bogota-bosa-05', 'Calle 65 Sur # 78H-30 (Piamonte)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Expocarnes Laureles Bosa', 'bogota-bosa-06', 'Cra. 80I # 73 Sur-14 (Laureles)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Carnes Selectas Porvenir', 'bogota-bosa-07', 'Calle 54 Sur # 93D-20 (El Porvenir)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Surticarnes Brasilia', 'bogota-bosa-08', 'Calle 52 Sur # 87D-12 (Brasilia)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Carnicería Charles de Gaulle', 'bogota-bosa-09', 'Calle 69 Sur # 77M-25 (Charles de Gaulle)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Frigorífico Bosa Estación', 'bogota-bosa-10', 'Calle 65 Sur # 77L-40 (Bosa Estación)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Carnes Finas Islandia', 'bogota-bosa-11', 'Cra. 81D # 72 Sur-19 (Islandia)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Distribuidora de Carnes Palestina', 'bogota-bosa-12', 'Calle 68 Sur # 80K-15 (Palestina)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Carnicería San Bernardino', 'bogota-bosa-13', 'Calle 74 Sur # 89B-30 (San Bernardino)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Surticarnes Olarte', 'bogota-bosa-14', 'Calle 57B Sur # 72D-18 (Olarte)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Carnes y Cortes Villa del Río', 'bogota-bosa-15', 'Calle 56 Sur # 63-24 (Villa del Río)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Expocarnes Clarelandia', 'bogota-bosa-16', 'Calle 58C Sur # 80H-12 (Clarelandia)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Carnicería Jiménez de Quesada', 'bogota-bosa-17', 'Calle 62 Sur # 78B-15 (Jiménez de Quesada)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Frigocarnes Santa Fe Bosa', 'bogota-bosa-18', 'Cra. 92 # 56F Sur-28 (Santa Fe)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Carnes Finas José María Carbonell', 'bogota-bosa-19', 'Calle 71 Sur # 78G-14 (Carbonell)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),
    ('Distribuidora de Carnes Atalayas', 'bogota-bosa-20', 'Cra. 99B # 60 Sur-20 (Atalayas)', 'Bogotá', 'Bogotá D.C.', 'Bosa', 'activa'),

    ('Carnicería 3 Estrellas', 'bogota-ciudad-bolivar-01', 'Cra. 46 # 69G Sur-11 (Jerusalén)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Surticarnes Lucero Alto', 'bogota-ciudad-bolivar-02', 'Cra. 18F # 64B Sur-20 (Lucero Alto)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Frigocarnes Meissen', 'bogota-ciudad-bolivar-03', 'Calle 60G Sur # 16B-15 (Meissen)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Distribuidora de Carnes San Francisco', 'bogota-ciudad-bolivar-04', 'Cra. 20 # 61 Sur-34 (San Francisco)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Carnes Finas Candelaria La Nueva', 'bogota-ciudad-bolivar-05', 'Calle 62B Sur # 22D-18 (Candelaria La Nueva)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Expocarnes Arborizadora Alta', 'bogota-ciudad-bolivar-06', 'Calle 70 Sur # 34-25 (Arborizadora Alta)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Carnicería Arborizadora Baja', 'bogota-ciudad-bolivar-07', 'Calle 59B Sur # 44A-12 (Arborizadora Baja)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Surticarnes Perdomo', 'bogota-ciudad-bolivar-08', 'Calle 63 Sur # 71F-30 (Ismael Perdomo)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Carnes Selectas Madelena', 'bogota-ciudad-bolivar-09', 'Calle 61 Sur # 66-19 (Madelena)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Frigocarnes Sierra Morena', 'bogota-ciudad-bolivar-10', 'Cra. 73 # 68C Sur-14 (Sierra Morena)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Carnicería El Ensueño', 'bogota-ciudad-bolivar-11', 'Calle 68 Sur # 51-20 (El Ensueño)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Distribuidora de Carnes Potosí', 'bogota-ciudad-bolivar-12', 'Calle 81 Sur # 42-15 (Potosí)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Carnes Finas Vista Hermosa', 'bogota-ciudad-bolivar-13', 'Cra. 18C # 71 Sur-28 (Vista Hermosa)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Surticarnes Paraíso', 'bogota-ciudad-bolivar-14', 'Calle 71P Sur # 27B-12 (El Paraíso)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Carnicería Tres Esquinas', 'bogota-ciudad-bolivar-15', 'Cra. 19D # 63 Sur-40 (Tres Esquinas)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Expocarnes Galicia', 'bogota-ciudad-bolivar-16', 'Calle 63A Sur # 73D-18 (Galicia)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Carnes y Cortes La Estancia', 'bogota-ciudad-bolivar-17', 'Calle 59C Sur # 74B-22 (La Estancia)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Frigorífico Compartir Bolívar', 'bogota-ciudad-bolivar-18', 'Cra. 18 # 66 Sur-15 (Compartir)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Carnicería Bella Flor', 'bogota-ciudad-bolivar-19', 'Calle 74B Sur # 26-30 (Bella Flor)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),
    ('Distribuidora de Carnes Caracolí', 'bogota-ciudad-bolivar-20', 'Calle 76B Sur # 73-14 (Caracolí)', 'Bogotá', 'Bogotá D.C.', 'Ciudad Bolívar', 'activa'),

    ('Carnicería Merca Express', 'bogota-san-cristobal-01', 'Cra. 9 Este # 28C-32 Sur (San Cristóbal Sur)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Carnes La Bendición', 'bogota-san-cristobal-02', 'Calle 48 Sur # 13F-56 Este (La Victoria)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Surticarnes 20 de Julio', 'bogota-san-cristobal-03', 'Calle 27 Sur # 5A-24 (20 de Julio)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Frigocarnes San Blas', 'bogota-san-cristobal-04', 'Calle 22 Sur # 3 Este-18 (San Blas)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Distribuidora de Carnes Sosiego', 'bogota-san-cristobal-05', 'Calle 17 Sur # 8-30 (Sosiego)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Carnes Finas Velódromo', 'bogota-san-cristobal-06', 'Calle 13 Sur # 10-15 (Ciudad Jardín Sur)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Expocarnes La Gloria', 'bogota-san-cristobal-07', 'Calle 43 Sur # 7B Este-20 (La Gloria)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Carnicería Altamira', 'bogota-san-cristobal-08', 'Cra. 12B Este # 42 Sur-14 (Altamira)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Surticarnes Juan Rey', 'bogota-san-cristobal-09', 'Calle 70 Sur # 14 Este-25 (Juan Rey)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Carnes Selectas Ramajal', 'bogota-san-cristobal-10', 'Calle 28 Sur # 11 Este-12 (Ramajal)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Frigocarnes San Isidro', 'bogota-san-cristobal-11', 'Cra. 7 # 33 Sur-18 (San Isidro)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Carnicería Bello Horizonte', 'bogota-san-cristobal-12', 'Calle 31B Sur # 3A Este-30 (Bello Horizonte)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Distribuidora de Carnes Granada Sur', 'bogota-san-cristobal-13', 'Calle 22 Sur # 1-15 (Granada Sur)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Carnes Finas Santa Ana Sur', 'bogota-san-cristobal-14', 'Calle 11 Sur # 6-24 (Santa Ana Sur)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Surticarnes Las Brisas', 'bogota-san-cristobal-15', 'Calle 5 Sur # 5-19 (Las Brisas)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Carnicería San Vicente', 'bogota-san-cristobal-16', 'Cra. 4 # 30 Sur-14 (San Vicente)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Expocarnes Guacamayas', 'bogota-san-cristobal-17', 'Calle 36B Sur # 2B-20 (Guacamayas)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Carnes y Cortes Moralba', 'bogota-san-cristobal-18', 'Calle 42A Sur # 15 Este-12 (Moralba)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Frigorífico Villa de los Alpes', 'bogota-san-cristobal-19', 'Calle 34 Sur # 1B-28 (Villa de los Alpes)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),
    ('Carnicería Montebello', 'bogota-san-cristobal-20', 'Cra. 1 # 24 Sur-15 (Montebello)', 'Bogotá', 'Bogotá D.C.', 'San Cristóbal', 'activa'),

    ('Carnicería Punta de Anca', 'bogota-rafael-uribe-01', 'Cra. 12H # 31A-41 Sur (Gustavo Restrepo)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Surticarnes Quiroga', 'bogota-rafael-uribe-02', 'Calle 32 Sur # 23-18 (Quiroga)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Frigocarnes Olaya', 'bogota-rafael-uribe-03', 'Calle 27 Sur # 21-30 (Olaya)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Distribuidora de Carnes Bravo Páez', 'bogota-rafael-uribe-04', 'Calle 36 Sur # 26-14 (Bravo Páez)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Carnes Finas Inglés', 'bogota-rafael-uribe-05', 'Calle 40 Sur # 25-22 (Inglés)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Expocarnes Claret', 'bogota-rafael-uribe-06', 'Calle 44 Sur # 24B-15 (Claret)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Carnicería San Jorge Sur', 'bogota-rafael-uribe-07', 'Calle 46 Sur # 13B-28 (San Jorge Sur)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Surticarnes Marruecos', 'bogota-rafael-uribe-08', 'Calle 49B Sur # 5Q-12 (Marruecos)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Carnes Selectas Molinos', 'bogota-rafael-uribe-09', 'Calle 51 Sur # 9-20 (Molinos del Sur)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Frigocarnes Diana Turbay', 'bogota-rafael-uribe-10', 'Calle 48X Sur # 3-15 (Diana Turbay)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Carnicería Marco Fidel Suárez', 'bogota-rafael-uribe-11', 'Cra. 13 # 45F-30 Sur (Marco Fidel Suárez)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Distribuidora de Carnes Murillo Toro', 'bogota-rafael-uribe-12', 'Calle 33 Sur # 13-19 (Murillo Toro)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Carnes Finas Centenario', 'bogota-rafael-uribe-13', 'Calle 25 Sur # 27-14 (Centenario)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Surticarnes Palermo Sur', 'bogota-rafael-uribe-14', 'Calle 49 Sur # 1-25 (Palermo Sur)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Carnicería La Picota', 'bogota-rafael-uribe-15', 'Cra. 5 # 52 Sur-18 (La Picota)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Expocarnes Granjas San Pablo', 'bogota-rafael-uribe-16', 'Calle 39 Sur # 12D-20 (Granjas de San Pablo)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Carnes y Cortes Bosque de San Carlos', 'bogota-rafael-uribe-17', 'Calle 31 Sur # 12C-15 (Bosque de San Carlos)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Frigorífico Lomas', 'bogota-rafael-uribe-18', 'Cra. 12D # 41 Sur-24 (Lomas)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Carnicería El Pesebre', 'bogota-rafael-uribe-19', 'Calle 47 Sur # 14-12 (El Pesebre)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),
    ('Distribuidora de Carnes Chircales', 'bogota-rafael-uribe-20', 'Calle 49C Sur # 5G-30 (Los Chircales)', 'Bogotá', 'Bogotá D.C.', 'Rafael Uribe Uribe', 'activa'),

    ('Central de Carnes de Usme 5', 'bogota-usme-01', 'Calle 69 Sur # 9A-62 (Marichuela)', 'Bogotá', 'Bogotá D.C.', 'Usme', 'activa'),
    ('Surticarnes Santa Librada', 'bogota-usme-02', 'Calle 75 Sur # 14-20 (Santa Librada)', 'Bogotá', 'Bogotá D.C.', 'Usme', 'activa'),
    ('Frigocarnes Alfonso López Usme', 'bogota-usme-03', 'Calle 91 Sur # 4-15 (Alfonso López)', 'Bogotá', 'Bogotá D.C.', 'Usme', 'activa'),
    ('Distribuidora de Carnes Chuniza', 'bogota-usme-04', 'Calle 86 Sur # 1H-30 (Chuniza)', 'Bogotá', 'Bogotá D.C.', 'Usme', 'activa'),
    ('Carnes Finas Yomasa', 'bogota-usme-05', 'Calle 81 Sur # 1-18 (Yomasa)', 'Bogotá', 'Bogotá D.C.', 'Usme', 'activa'),
    ('Expocarnes Comuneros Usme', 'bogota-usme-06', 'Calle 98 Sur # 3B-24 (Comuneros)', 'Bogotá', 'Bogotá D.C.', 'Usme', 'activa'),
    ('Carnicería Usme Centro', 'bogota-usme-07', 'Calle 137 Sur # 3-12 (Usme Centro)', 'Bogotá', 'Bogotá D.C.', 'Usme', 'activa'),
    ('Surticarnes Venecia', 'bogota-tunjuelito-01', 'Diagonal 44 Sur # 53-20 (Venecia)', 'Bogotá', 'Bogotá D.C.', 'Tunjuelito', 'activa'),
    ('Frigocarnes San Vicente Ferrer', 'bogota-tunjuelito-02', 'Calle 53 Sur # 33-15 (San Vicente Ferrer)', 'Bogotá', 'Bogotá D.C.', 'Tunjuelito', 'activa'),
    ('Distribuidora de Carnes Tunal', 'bogota-tunjuelito-03', 'Calle 48B Sur # 24-30 (Ciudad Tunal)', 'Bogotá', 'Bogotá D.C.', 'Tunjuelito', 'activa'),
    ('Carnes Finas San Carlos', 'bogota-tunjuelito-04', 'Calle 51 Sur # 19-14 (San Carlos)', 'Bogotá', 'Bogotá D.C.', 'Tunjuelito', 'activa'),
    ('Expocarnes Fátima', 'bogota-tunjuelito-05', 'Calle 50A Sur # 36-22 (Fátima)', 'Bogotá', 'Bogotá D.C.', 'Tunjuelito', 'activa'),
    ('Carnicería Nuevo Muzú', 'bogota-tunjuelito-06', 'Cra. 54 # 52A-18 Sur (Nuevo Muzú)', 'Bogotá', 'Bogotá D.C.', 'Tunjuelito', 'activa'),
    ('Carnes Viviana', 'bogota-antonio-narino-01', 'Cra. 34A # 29-36 Sur (Eduardo Frei)', 'Bogotá', 'Bogotá D.C.', 'Antonio Nariño', 'activa'),
    ('Carnes Finas La Especial Santander', 'bogota-antonio-narino-02', 'Calle 27 Sur # 29-15 (Santander)', 'Bogotá', 'Bogotá D.C.', 'Antonio Nariño', 'activa'),
    ('Surticarnes Restrepo', 'bogota-antonio-narino-03', 'Calle 19 Sur # 18-30 (Restrepo)', 'Bogotá', 'Bogotá D.C.', 'Antonio Nariño', 'activa'),
    ('Frigocarnes Plaza del Restrepo', 'bogota-antonio-narino-04', 'Cra. 19 # 18-51 Sur, Puesto Cárnicos (Restrepo)', 'Bogotá', 'Bogotá D.C.', 'Antonio Nariño', 'activa'),
    ('Distribuidora de Carnes Ciudad Berna', 'bogota-antonio-narino-05', 'Calle 9 Sur # 11A-24 (Ciudad Berna)', 'Bogotá', 'Bogotá D.C.', 'Antonio Nariño', 'activa'),
    ('Carnes Finas Policarpa', 'bogota-antonio-narino-06', 'Calle 3 Sur # 10-18 (Policarpa)', 'Bogotá', 'Bogotá D.C.', 'Antonio Nariño', 'activa'),
    ('Expocarnes La Fragua', 'bogota-antonio-narino-07', 'Calle 15 Sur # 29B-14 (La Fragua)', 'Bogotá', 'Bogotá D.C.', 'Antonio Nariño', 'activa')
ON DUPLICATE KEY UPDATE
    nombre = VALUES(nombre),
    direccion = VALUES(direccion),
    ciudad = VALUES(ciudad),
    departamento = VALUES(departamento),
    localidad = VALUES(localidad),
    estado = VALUES(estado);

ALTER TABLE `administradores`
  ADD COLUMN `tienda_id` int(10) unsigned NOT NULL DEFAULT 1 AFTER `id`,
  ADD COLUMN `rol` enum('propietario','administrador','cajero') NOT NULL DEFAULT 'administrador' AFTER `password_hash`,
  ADD COLUMN `password_change_required` tinyint(1) NOT NULL DEFAULT 0 AFTER `activo`,
  ADD KEY `idx_administradores_tienda_activo` (`tienda_id`,`activo`),
  ADD CONSTRAINT `fk_administradores_tienda`
    FOREIGN KEY (`tienda_id`) REFERENCES `tiendas` (`id`) ON UPDATE CASCADE;

ALTER TABLE `productos`
  ADD COLUMN `tienda_id` int(10) unsigned NOT NULL DEFAULT 1 AFTER `id`,
  ADD KEY `idx_productos_tienda_categoria_activo` (`tienda_id`,`categoria_id`,`activo`),
  ADD CONSTRAINT `fk_productos_tienda`
    FOREIGN KEY (`tienda_id`) REFERENCES `tiendas` (`id`) ON UPDATE CASCADE;

-- Copia el catalogo de IMO a las carnicerias como datos de demostracion.
INSERT INTO `productos` (
  `tienda_id`,
  `nombre`,
  `tipo_corte`,
  `categoria_id`,
  `imagen_url`,
  `unidad_medida`,
  `precio`,
  `stock`,
  `activo`,
  `fecha_registro`,
  `fecha_actualizacion`
)
SELECT
  tiendas_destino.id,
  producto_imo.nombre,
  producto_imo.tipo_corte,
  producto_imo.categoria_id,
  producto_imo.imagen_url,
  producto_imo.unidad_medida,
  producto_imo.precio,
  producto_imo.stock,
  producto_imo.activo,
  producto_imo.fecha_registro,
  producto_imo.fecha_actualizacion
FROM tiendas AS tienda_imo
INNER JOIN productos AS producto_imo
  ON producto_imo.tienda_id = tienda_imo.id
INNER JOIN tiendas AS tiendas_destino
  ON tiendas_destino.id <> tienda_imo.id
 AND tiendas_destino.estado = 'activa'
WHERE tienda_imo.slug = 'districarnes-imo'
  AND NOT EXISTS (
    SELECT 1
    FROM productos AS producto_existente
    WHERE producto_existente.tienda_id = tiendas_destino.id
      AND producto_existente.nombre = producto_imo.nombre
      AND producto_existente.tipo_corte <=> producto_imo.tipo_corte
      AND producto_existente.categoria_id = producto_imo.categoria_id
      AND producto_existente.unidad_medida = producto_imo.unidad_medida
  );

ALTER TABLE `ventas`
  ADD COLUMN `tienda_id` int(10) unsigned NOT NULL DEFAULT 1 AFTER `id`,
  ADD KEY `idx_ventas_tienda_fecha` (`tienda_id`,`fecha`),
  ADD CONSTRAINT `fk_ventas_tienda`
    FOREIGN KEY (`tienda_id`) REFERENCES `tiendas` (`id`) ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS `horarios_tienda` (
  `tienda_id` int(10) unsigned NOT NULL,
  `dia_semana` tinyint(3) unsigned NOT NULL,
  `hora_apertura` time DEFAULT NULL,
  `hora_cierre` time DEFAULT NULL,
  `cerrado` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`tienda_id`,`dia_semana`),
  CONSTRAINT `fk_horarios_tienda`
    FOREIGN KEY (`tienda_id`) REFERENCES `tiendas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_horarios_dia` CHECK (`dia_semana` BETWEEN 0 AND 6),
  CONSTRAINT `chk_horarios_intervalo` CHECK (
    (`cerrado` = 1 AND `hora_apertura` IS NULL AND `hora_cierre` IS NULL)
    OR (`cerrado` = 0 AND `hora_apertura` IS NOT NULL AND `hora_cierre` IS NOT NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pedidos` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `codigo_publico` char(36) NOT NULL,
  `tienda_id` int(10) unsigned NOT NULL,
  `fecha_turno` date DEFAULT NULL,
  `numero_turno` varchar(8) DEFAULT NULL,
  `cliente_nombre` varchar(120) NOT NULL,
  `cliente_telefono` varchar(32) DEFAULT NULL,
  `cliente_correo` varchar(254) DEFAULT NULL,
  `notas_cliente` varchar(500) DEFAULT NULL,
  `estado` enum('recibido','confirmado','preparando','entregado','cancelado') NOT NULL DEFAULT 'recibido',
  `estado_pago` enum('pendiente','pagado','reembolsado') NOT NULL DEFAULT 'pendiente',
  `metodo_pago` enum('efectivo','tarjeta','transferencia') DEFAULT NULL,
  `comprobante_pago` varchar(64) DEFAULT NULL,
  `subtotal_estimado` decimal(12,2) NOT NULL,
  `total_final` decimal(12,2) DEFAULT NULL,
  `recoger_despues_de` datetime DEFAULT NULL,
  `aceptado_en` datetime DEFAULT NULL,
  `listo_en` datetime DEFAULT NULL,
  `entregado_en` datetime DEFAULT NULL,
  `cancelado_en` datetime DEFAULT NULL,
  `motivo_cancelacion` varchar(300) DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pedidos_codigo_publico` (`codigo_publico`),
  UNIQUE KEY `uq_pedidos_turno_diario` (`tienda_id`,`fecha_turno`,`numero_turno`),
  KEY `idx_pedidos_tienda_estado_fecha` (`tienda_id`,`estado`,`fecha_creacion`),
  KEY `idx_pedidos_tienda_pago_fecha` (`tienda_id`,`estado_pago`,`fecha_creacion`),
  KEY `idx_pedidos_cliente_telefono` (`tienda_id`,`cliente_telefono`),
  KEY `idx_pedidos_cliente_correo_fecha` (`cliente_correo`,`fecha_creacion`),
  CONSTRAINT `fk_pedidos_tienda`
    FOREIGN KEY (`tienda_id`) REFERENCES `tiendas` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `chk_pedidos_subtotal` CHECK (`subtotal_estimado` >= 0),
  CONSTRAINT `chk_pedidos_total_final` CHECK (`total_final` IS NULL OR `total_final` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `codigos_acceso_pedidos_cliente` (
  `correo` varchar(254) NOT NULL,
  `codigo_hash` varchar(255) NOT NULL,
  `intentos_fallidos` tinyint unsigned NOT NULL DEFAULT 0,
  `expira_en` datetime NOT NULL,
  `reenviar_despues` datetime NOT NULL,
  `usado_en` datetime DEFAULT NULL,
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp()
    ON UPDATE current_timestamp(),
  PRIMARY KEY (`correo`),
  KEY `idx_codigo_acceso_cliente_expira` (`expira_en`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `turnos_diarios` (
  `tienda_id` int(10) unsigned NOT NULL,
  `fecha` date NOT NULL,
  `ultimo_numero` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`tienda_id`,`fecha`),
  CONSTRAINT `fk_turnos_diarios_tienda`
    FOREIGN KEY (`tienda_id`) REFERENCES `tiendas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `detalle_pedido` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pedido_id` bigint(20) unsigned NOT NULL,
  `producto_id` int(10) unsigned DEFAULT NULL,
  `nombre_producto` varchar(120) NOT NULL,
  `categoria_nombre` varchar(50) NOT NULL,
  `tipo_corte` varchar(100) DEFAULT NULL,
  `unidad_medida` enum('kg','lb','unidad') NOT NULL,
  `cantidad_solicitada` decimal(10,3) NOT NULL,
  `cantidad_preparada` decimal(10,3) DEFAULT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `subtotal_estimado` decimal(12,2) NOT NULL,
  `subtotal_final` decimal(12,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_detalle_pedido_pedido` (`pedido_id`),
  KEY `idx_detalle_pedido_producto` (`producto_id`),
  CONSTRAINT `fk_detalle_pedido_pedido`
    FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_detalle_pedido_producto`
    FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_detalle_cantidad_solicitada` CHECK (`cantidad_solicitada` > 0),
  CONSTRAINT `chk_detalle_cantidad_preparada` CHECK (`cantidad_preparada` IS NULL OR `cantidad_preparada` > 0),
  CONSTRAINT `chk_detalle_precio` CHECK (`precio_unitario` >= 0),
  CONSTRAINT `chk_detalle_subtotal_estimado` CHECK (`subtotal_estimado` >= 0),
  CONSTRAINT `chk_detalle_subtotal_final` CHECK (`subtotal_final` IS NULL OR `subtotal_final` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pagos_pedido` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pedido_id` bigint(20) unsigned NOT NULL,
  `metodo` enum('efectivo','tarjeta','transferencia') NOT NULL,
  `estado` enum('pendiente','confirmado','reembolsado','fallido') NOT NULL DEFAULT 'pendiente',
  `monto` decimal(12,2) NOT NULL,
  `referencia` varchar(120) DEFAULT NULL,
  `registrado_por` int(10) unsigned DEFAULT NULL,
  `pagado_en` datetime DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_pagos_pedido_estado` (`pedido_id`,`estado`),
  CONSTRAINT `fk_pagos_pedido`
    FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pagos_administrador`
    FOREIGN KEY (`registrado_por`) REFERENCES `administradores` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_pagos_monto` CHECK (`monto` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `historial_pedido` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pedido_id` bigint(20) unsigned NOT NULL,
  `administrador_id` int(10) unsigned DEFAULT NULL,
  `estado_anterior` varchar(20) DEFAULT NULL,
  `estado_nuevo` varchar(20) NOT NULL,
  `comentario` varchar(500) DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_historial_pedido_fecha` (`pedido_id`,`fecha_creacion`),
  CONSTRAINT `fk_historial_pedido_pedido`
    FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_historial_pedido_administrador`
    FOREIGN KEY (`administrador_id`) REFERENCES `administradores` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notificaciones` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tienda_id` int(10) unsigned NOT NULL,
  `administrador_id` int(10) unsigned DEFAULT NULL,
  `pedido_id` bigint(20) unsigned DEFAULT NULL,
  `tipo` varchar(40) NOT NULL,
  `titulo` varchar(160) NOT NULL,
  `mensaje` varchar(500) NOT NULL,
  `leida_en` datetime DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_notificaciones_tienda_fecha` (`tienda_id`,`fecha_creacion`),
  KEY `idx_notificaciones_usuario_leida` (`administrador_id`,`leida_en`,`fecha_creacion`),
  CONSTRAINT `fk_notificaciones_tienda`
    FOREIGN KEY (`tienda_id`) REFERENCES `tiendas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_notificaciones_administrador`
    FOREIGN KEY (`administrador_id`) REFERENCES `administradores` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_notificaciones_pedido`
    FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `movimientos_inventario` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tienda_id` int(10) unsigned NOT NULL,
  `producto_id` int(10) unsigned NOT NULL,
  `pedido_id` bigint(20) unsigned DEFAULT NULL,
  `administrador_id` int(10) unsigned DEFAULT NULL,
  `tipo` enum('entrada','ajuste','reserva','liberacion','salida') NOT NULL,
  `cantidad` decimal(10,3) NOT NULL,
  `stock_anterior` decimal(10,3) NOT NULL,
  `stock_nuevo` decimal(10,3) NOT NULL,
  `nota` varchar(300) DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_inventario_producto_fecha` (`producto_id`,`fecha_creacion`),
  KEY `idx_inventario_tienda_fecha` (`tienda_id`,`fecha_creacion`),
  KEY `idx_inventario_pedido` (`pedido_id`),
  CONSTRAINT `fk_inventario_tienda`
    FOREIGN KEY (`tienda_id`) REFERENCES `tiendas` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_inventario_producto`
    FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_inventario_pedido`
    FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_inventario_administrador`
    FOREIGN KEY (`administrador_id`) REFERENCES `administradores` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_inventario_cantidad` CHECK (`cantidad` > 0),
  CONSTRAINT `chk_inventario_stock` CHECK (`stock_anterior` >= 0 AND `stock_nuevo` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `auditoria_eventos` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tienda_id` int(10) unsigned NOT NULL,
  `administrador_id` int(10) unsigned DEFAULT NULL,
  `entidad` varchar(40) NOT NULL,
  `entidad_id` bigint(20) unsigned DEFAULT NULL,
  `accion` enum('creacion','actualizacion','eliminacion') NOT NULL,
  `datos_anteriores` json DEFAULT NULL,
  `datos_nuevos` json DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_auditoria_tienda_fecha` (`tienda_id`,`fecha_creacion`),
  KEY `idx_auditoria_entidad` (`entidad`,`entidad_id`,`fecha_creacion`),
  CONSTRAINT `fk_auditoria_tienda`
    FOREIGN KEY (`tienda_id`) REFERENCES `tiendas` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_auditoria_administrador`
    FOREIGN KEY (`administrador_id`) REFERENCES `administradores` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tokens_recuperacion` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `administrador_id` int(10) unsigned NOT NULL,
  `token_hash` varchar(255) NOT NULL,
  `expira_en` datetime NOT NULL,
  `intentos_fallidos` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `usado_en` datetime DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tokens_recuperacion_hash` (`token_hash`),
  KEY `idx_tokens_recuperacion_usuario_expira` (`administrador_id`,`expira_en`),
  CONSTRAINT `fk_tokens_recuperacion_administrador`
    FOREIGN KEY (`administrador_id`) REFERENCES `administradores` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sesiones_administrador` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `administrador_id` int(10) unsigned NOT NULL,
  `token_hash` char(64) NOT NULL,
  `expira_en` datetime NOT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sesiones_administrador_token_hash` (`token_hash`),
  KEY `idx_sesiones_administrador_usuario_expira` (`administrador_id`,`expira_en`),
  CONSTRAINT `fk_sesiones_administrador_usuario`
    FOREIGN KEY (`administrador_id`) REFERENCES `administradores` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `registros_propietario_pendientes` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `nombre_tienda` varchar(120) NOT NULL,
  `direccion` varchar(200) NOT NULL,
  `localidad` varchar(100) NOT NULL,
  `ciudad` varchar(100) NOT NULL DEFAULT 'Bogotá',
  `departamento` varchar(100) NOT NULL DEFAULT 'Bogotá D.C.',
  `latitud` decimal(9,6) DEFAULT NULL,
  `longitud` decimal(9,6) DEFAULT NULL,
  `nombre_propietario` varchar(100) NOT NULL,
  `correo` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `codigo_hash` varchar(255) NOT NULL,
  `intentos_fallidos` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `expira_en` datetime NOT NULL,
  `reenviar_despues` datetime NOT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_registro_propietario_correo` (`correo`),
  KEY `idx_registro_propietario_expira` (`expira_en`),
  CONSTRAINT `chk_registro_pendiente_latitud` CHECK (`latitud` IS NULL OR `latitud` BETWEEN -90 AND 90),
  CONSTRAINT `chk_registro_pendiente_longitud` CHECK (`longitud` IS NULL OR `longitud` BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `schema_migrations` (`version`)
VALUES ('000_carnicerias_bogota.sql'), ('001_integridad_datos.sql'), ('002_catalogo_demo_carnicerias.sql'), ('003_turnos_pedidos.sql'), ('004_telefono_pedido_opcional.sql'), ('005_sesiones_administrador.sql'), ('006_cambio_contrasena_temporal.sql'), ('007_registro_con_codigo.sql'), ('008_ubicacion_registro_tienda.sql'), ('009_recuperacion_con_codigo.sql'), ('011_banner_tienda.sql'), ('012_eslogan_tienda.sql');

SET FOREIGN_KEY_CHECKS=1;
