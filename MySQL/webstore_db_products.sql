-- MySQL dump 10.13  Distrib 8.0.41, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: webstore_db
-- ------------------------------------------------------
-- Server version	8.0.39

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `product_id` int NOT NULL AUTO_INCREMENT,
  `category_id` int DEFAULT NULL,
  `product_name` varchar(100) NOT NULL,
  `product_description` text,
  `product_normal_price` decimal(10,2) DEFAULT NULL,
  `product_price_promotion` decimal(10,2) DEFAULT NULL,
  `product_images` varchar(255) DEFAULT NULL,
  `stock_quantity` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`product_id`),
  KEY `products_ibfk_1` (`category_id`),
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,1,'CRYBABY Crying For Love Series-Vinyl Plush Hanging Card (Love You Cherry Much)','Limited edition collectible toy.',1050.00,999.00,'/images/CRYBABY Crying For Love Series-Vinyl Plush Hanging Card2.jpg',20,'2025-03-14 04:10:13'),(2,2,'Sonny Angel mini figure Dog Time Series','Sonny Angel meets beloved dog breeds in this adorable series, featuring a furry face and hoodie for a lively, charming touch to your day.',399.00,350.00,'/images/dogtime.webp',100,'2025-03-14 04:10:13'),(3,3,'FINDING UNICORN Agan Dream House Series','Agan-YEAOHUA blends psychedelic art with warmth, using vibrant colors and multi-pupil characters to express layered emotions. It seeks to heal and bring quiet warmth to life.',500.00,NULL,'/images/FINDING UNICORN Agan Dream House Series Blind Box.webp',80,'2025-03-14 04:10:13'),(4,4,'MIMI the poem of nature series','The drizzle slows time, while warmth quietly converses with nature. MIMI harmonizes with the environment, becoming part of the endless poem of nature.',390.00,NULL,'/images/MiMi The Poem Of Nature.png',29,'2025-03-14 04:10:13'),(5,5,'GREAT POWER FORTUNE Classic Lucky Fortune Cat','Diligent fortune cats work day in and day out to attract wealth for their masters. Years of hard work finally paid off, as they have now developed gigantic macho arms.',400.00,NULL,'/images/GREAT POWER FORTUNE Classic Lucky Fortune Cat.jpg',50,'2025-03-14 04:10:13'),(6,6,'Crayon Shin-chan Career Series 2','A variety of new professions are now online!  NavigatCheck out Crayon’s working day plog!',350.00,300.00,'/images/Crayon Shinchan Career path Set.jpg',130,'2025-03-14 04:10:13');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-03-14 12:25:42
