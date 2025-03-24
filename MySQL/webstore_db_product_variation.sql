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
-- Table structure for table `product_variation`
--

DROP TABLE IF EXISTS `product_variation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_variation` (
  `variation_id` int NOT NULL AUTO_INCREMENT,
  `product_id` int DEFAULT NULL,
  `variation_value` varchar(100) DEFAULT NULL,
  `stock_quantity` int NOT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `discount_percentage` enum('0','5','10') NOT NULL,
  `discount_price` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`variation_id`),
  KEY `product_variation_ibfk_1` (`product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=259 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_variation`
--

LOCK TABLES `product_variation` WRITE;
/*!40000 ALTER TABLE `product_variation` DISABLE KEYS */;
INSERT INTO `product_variation` VALUES (3,69,'KANCHO with VASE',83,500.00,'0',500.00),(4,69,'PUPPY with RICO',80,550.00,'10',495.00),(5,69,'HAM with RICO',0,550.00,'10',495.00),(6,69,'CELEBRATION with RICO',81,550.00,'10',495.00),(10,44,'Whole set',2,2000.00,'0',2000.00),(11,44,'Single Box',0,400.00,'5',380.00),(12,6,'Whole set',0,3000.00,'0',3000.00),(67,69,'Whole set',50,5000.00,'5',4750.00),(68,69,'Single Box',6,450.00,'5',427.50),(75,3,'Whole set',5,5000.00,'0',5000.00),(76,3,'Single Box',1,600.00,'5',570.00),(124,50,'Whole set',2,2900.00,'0',2900.00),(125,50,'Single Box',5,300.00,'5',285.00),(126,1,'Whole set',5,6000.00,'0',6000.00),(127,1,'Single Box',6,600.00,'5',570.00),(128,57,'Whole set',6,5000.00,'0',5000.00),(129,57,'Single Box',40,500.00,'5',475.00),(130,45,'Whole set',41,5000.00,'5',4750.00),(131,45,'Single Box',12,550.00,'10',495.00),(132,53,'Whole set',11,4000.00,'0',4000.00),(133,53,'Single Box',30,400.00,'5',380.00),(134,6,'Single Box',2,300.00,'0',300.00),(135,7,'Whole set',50,8000.00,'0',8000.00),(136,7,'Single Box',2,600.00,'0',600.00),(137,13,'Whole set',44,8900.00,'0',8900.00),(138,13,'Single Box',12,1200.00,'0',1200.00),(139,19,'Whole set',11,5500.00,'0',5500.00),(140,19,'Single Box',0,550.00,'5',522.50),(141,25,'Whole set',5,5500.00,'0',5500.00),(142,25,'Single Box',9,550.00,'0',550.00),(143,59,'Whole set',99,4500.00,'0',4500.00),(144,59,'Single Box',51,390.00,'5',370.50),(145,36,'Whole set',13,3900.00,'0',3900.00),(146,36,'Single Box',21,380.00,'10',342.00),(147,5,'Whole set',3,3900.00,'0',3900.00),(148,5,'Single Box',4,350.00,'5',332.50),(149,60,'Whole set',0,4000.00,'0',4000.00),(150,60,'Single Box',10,380.00,'0',380.00),(151,29,'Whole set',3,4500.00,'0',4500.00),(152,29,'Single Box',11,400.00,'0',400.00),(153,23,'Whole set',14,4500.00,'0',4500.00),(154,23,'Single Box',33,390.00,'0',390.00),(155,63,'Whole set',1,6000.00,'0',6000.00),(156,63,'Single Box',17,550.00,'5',522.50),(157,16,'Whole set',3,4500.00,'0',4500.00),(158,16,'Single Box',9,390.00,'0',390.00),(159,40,'Whole set',1,5500.00,'5',5225.00),(160,40,'Single Box',12,500.00,'10',450.00),(161,10,'Whole set',2,4000.00,'0',4000.00),(162,10,'Single Box',1,350.00,'0',350.00),(163,34,'Whole set',11,3900.00,'0',3900.00),(164,34,'Single Box',19,350.00,'0',350.00),(165,55,'Whole set',19,5000.00,'0',5000.00),(166,55,'Single Box',20,400.00,'0',400.00),(167,56,'Whole set',44,2900.00,'0',2900.00),(168,56,'Single Box',36,250.00,'5',237.50),(169,31,'Whole set',2,5900.00,'0',5900.00),(170,31,'Single Box',41,550.00,'0',550.00),(171,47,'Whole set',1,5500.00,'0',5500.00),(172,47,'Single Box',16,550.00,'5',522.50),(173,58,'Whole set',12,5000.00,'0',5000.00),(174,58,'Single Box',31,450.00,'0',450.00),(175,70,'Whole set',9,4000.00,'0',4000.00),(176,70,'Single Box',58,300.00,'0',300.00),(177,71,'Whole set',60,4100.00,'10',3690.00),(178,71,'Single Box',74,350.00,'5',332.50),(179,48,'Whole set',6,3900.00,'0',3900.00),(180,48,'Single Box',21,350.00,'0',350.00),(181,42,'Whole set',24,3900.00,'0',3900.00),(182,42,'Single Box',21,350.00,'0',350.00),(183,72,'Whole set',8,3900.00,'0',3900.00),(184,72,'Single Box',48,350.00,'5',332.50),(185,62,'Whole set',63,1500.00,'0',1500.00),(186,62,'Single Box',98,200.00,'5',190.00),(187,49,'Whole set',13,16900.00,'0',16900.00),(188,49,'Single Box',5,6900.00,'0',6900.00),(189,64,'Whole set',3,5000.00,'0',5000.00),(190,64,'Single Box',66,450.00,'0',450.00),(191,4,'Whole set',69,5000.00,'0',5000.00),(192,4,'Single Box',63,450.00,'0',450.00),(193,28,'Whole set',114,3200.00,'0',3200.00),(194,28,'Single Box',98,300.00,'0',300.00),(195,24,'Whole set',47,3600.00,'0',3600.00),(196,24,'Single Box',52,300.00,'5',285.00),(197,9,'Whole set',14,5500.00,'0',5500.00),(198,9,'Single Box',66,500.00,'5',475.00),(199,30,'Whole set',2,5500.00,'5',5225.00),(200,30,'Single Box',2,360.00,'10',324.00),(201,54,'Whole set',0,5320.00,'0',5320.00),(202,54,'Single Box',1,259.00,'0',259.00),(203,22,'Whole set',0,3650.00,'0',3650.00),(204,22,'Single Box',1,456.00,'0',456.00),(205,35,'Whole set',0,4500.00,'0',4500.00),(206,35,'Single Box',1,365.00,'0',365.00),(207,67,'Whole set',2,3560.00,'0',3560.00),(208,67,'Single Box',0,360.00,'0',360.00),(209,27,'Whole set',4,3555.00,'0',3555.00),(210,27,'Single Box',0,259.00,'0',259.00),(211,11,'Whole set',0,4950.00,'0',4950.00),(212,11,'Single Box',2,350.00,'0',350.00),(213,65,'Whole set',0,4100.00,'0',4100.00),(214,65,'Single Box',1,390.00,'0',390.00),(215,17,'Whole set',55,5550.00,'0',5550.00),(216,17,'Single Box',5,498.00,'5',473.10),(217,41,'Whole set',4,4500.00,'0',4500.00),(218,41,'Single Box',0,410.04,'0',410.04),(219,21,'Whole set',0,3560.00,'0',3560.00),(220,21,'Single Box',3,320.00,'0',320.00),(221,37,'Whole set',1,5600.00,'0',5600.00),(222,37,'Single Box',9,540.00,'10',486.00),(223,18,'Whole set',55,4780.00,'5',4541.00),(224,18,'Single Box',4,390.00,'10',351.00),(225,66,'Whole set',4,4560.00,'5',4332.00),(226,66,'Single Box',5,390.00,'10',351.00),(227,38,'Whole set',4,3120.00,'0',3120.00),(228,38,'Single Box',0,320.00,'0',320.00),(229,26,'Whole set',4,3510.00,'0',3510.00),(230,26,'Single Box',0,300.00,'0',300.00),(231,32,'Whole set',0,3500.00,'0',3500.00),(232,32,'Single Box',9,290.00,'0',290.00),(233,8,'Whole set',55,4100.00,'0',4100.00),(234,8,'Single Box',5,350.00,'10',315.00),(235,14,'Whole set',0,3000.00,'0',3000.00),(236,14,'Single Box',5,250.00,'0',250.00),(237,68,'Whole set',0,3000.00,'0',3000.00),(238,68,'Single Box',4,250.00,'5',237.50),(239,20,'Whole set',7,3000.00,'5',2850.00),(240,20,'Single Box',4,300.00,'10',270.00),(241,2,'Whole set',0,3000.00,'0',3000.00),(242,2,'Single Box',4,300.00,'0',300.00),(243,61,'Whole set',0,5000.00,'0',5000.00),(244,61,'Single Box',1,389.00,'0',389.00),(245,33,'Whole set',0,4500.00,'0',4500.00),(246,33,'Single Box',6,456.00,'0',456.00),(247,52,'Whole set',0,3000.00,'0',3000.00),(248,52,'Single Box',7,300.00,'0',300.00),(249,43,'Whole set',544,4400.00,'10',3960.00),(250,43,'Single Box',41,450.00,'10',405.00),(251,15,'Whole set',3,4500.00,'10',4050.00),(252,15,'Single Box',7,360.00,'5',342.00),(253,12,'Whole set',7,4000.00,'0',4000.00),(254,12,'Single Box',5,390.00,'5',370.50),(255,46,'Whole set',4,2880.00,'0',2880.00),(256,46,'Single Box',1,250.00,'0',250.00),(257,51,'Whole set',10,3550.00,'0',3550.00),(258,51,'Single Box',4,350.00,'5',332.50);
/*!40000 ALTER TABLE `product_variation` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-03-24  7:44:51
