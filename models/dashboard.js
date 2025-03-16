const db = require("../config/db");

const Dashboard = {
  async getStats(page = 1, limit = 10) {
    let offset = (page - 1) * limit; // คำนวณ OFFSET
    try {
      // Query: ดึงข้อมูลยอดขายวันนี้
      const [[todaysSales]] = await db.query(
        `SELECT IFNULL(SUM(total_revenue), 0) AS todaysSalesRevenue 
         FROM sales_history WHERE DATE(sold_at) = CURDATE();`
      );

      // Query: ดึงรายได้รวมทั้งหมด
      const [[totalRevenue]] = await db.query(
        `SELECT IFNULL(SUM(total_revenue), 0) AS totalRevenue FROM sales_history;`
      );

      // Query: จำนวนสินค้าทั้งหมด
      const [[totalProducts]] = await db.query(
        `SELECT COUNT(*) AS totalProducts FROM products;`
      );

      // Query: จำนวนออเดอร์ที่สำเร็จ
      const [[totalSales]] = await db.query(
        `SELECT COUNT(DISTINCT order_id) AS totalSales FROM sales_history;`
      );

      // Query: คำนวณจำนวนออเดอร์ทั้งหมด
      const [[{ totalOrders }]] = await db.query(
        `SELECT COUNT(DISTINCT order_id) AS totalOrders FROM sales_history;`
      );

      // Query: ยอดขายรายสัปดาห์ (Weekly Sales)
      const [weeklySales] = await db.query(`
        WITH weeks AS (
            SELECT YEARWEEK(NOW(), 1) - (n - 1) AS week_number,
                DATE_SUB(DATE_ADD(NOW(), INTERVAL -(WEEKDAY(NOW())) DAY), INTERVAL (n - 1) WEEK) AS start_date,
                DATE_SUB(DATE_ADD(NOW(), INTERVAL -(WEEKDAY(NOW())) DAY), INTERVAL (n - 1) WEEK) + INTERVAL 6 DAY AS end_date
            FROM (SELECT 1 n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5) num
        )
        SELECT
            CONCAT(DATE_FORMAT(w.start_date, '%b %d'), ' - ', DATE_FORMAT(w.end_date, '%b %d')) AS period,
            COALESCE(SUM(s.total_revenue), 0) AS revenue
        FROM weeks w
        LEFT JOIN sales_history s ON YEARWEEK(s.sold_at, 1) = w.week_number
        GROUP BY w.start_date, w.end_date
        ORDER BY w.start_date;
      `);

      // Query: ยอดขายรายเดือน (Monthly Sales)
      const [monthlySales] = await db.query(`
        SELECT LEFT(months.period, 3) AS period, COALESCE(SUM(s.total_revenue), 0) AS revenue
        FROM (
            SELECT 'January' AS period UNION ALL SELECT 'February' UNION ALL SELECT 'March'
            UNION ALL SELECT 'April' UNION ALL SELECT 'May' UNION ALL SELECT 'June'
            UNION ALL SELECT 'July' UNION ALL SELECT 'August' UNION ALL SELECT 'September'
            UNION ALL SELECT 'October' UNION ALL SELECT 'November' UNION ALL SELECT 'December'
        ) months
        LEFT JOIN sales_history s ON MONTHNAME(s.sold_at) = months.period AND YEAR(s.sold_at) = YEAR(CURDATE())
        GROUP BY months.period
        ORDER BY FIELD(months.period, 'January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December');
      `);

      // Query: ยอดขายรายปี (Yearly Sales)
      const [yearlySales] = await db.query(`
        SELECT y.period, COALESCE(SUM(s.total_revenue), 0) AS revenue
        FROM (
            SELECT YEAR(CURDATE()) AS period
            UNION ALL SELECT YEAR(CURDATE()) - 1
            UNION ALL SELECT YEAR(CURDATE()) - 2
            UNION ALL SELECT YEAR(CURDATE()) - 3
            UNION ALL SELECT YEAR(CURDATE()) - 4
            UNION ALL SELECT YEAR(CURDATE()) - 5
            UNION ALL SELECT YEAR(CURDATE()) - 6
            UNION ALL SELECT YEAR(CURDATE()) - 7
            UNION ALL SELECT YEAR(CURDATE()) - 8
            UNION ALL SELECT YEAR(CURDATE()) - 9
        ) y
        LEFT JOIN sales_history s ON YEAR(s.sold_at) = y.period
        GROUP BY y.period
        ORDER BY y.period;
      `);

      // Query: ดึงสินค้าขายดี Top 3 Best Sellers
      const [bestSellers] = await db.query(`
        SELECT
            p.product_name AS name,
            p.product_images AS image,
            COUNT(s.order_id) AS sales,
            SUM(s.total_revenue) AS total_revenue
        FROM sales_history s
        JOIN products p ON s.sales_id = p.product_id
        GROUP BY p.product_id
        ORDER BY sales DESC
        LIMIT 4;
      `);

      const [recentOrders] = await db.query(
        `SELECT 
            p.product_name AS product,  -- ✅ เพิ่มการดึงชื่อสินค้า
            s.order_id AS orderId,
            DATE_FORMAT(s.sold_at, '%b %d, %Y') AS date,
            COALESCE(u.username, 'Unknown') AS customer,  
            COALESCE(SUM(s.total_revenue), 0) AS amount
        FROM sales_history s
        JOIN products p ON s.sales_id = p.product_id  -- ✅ JOIN กับ products เพื่อดึงชื่อสินค้า
        LEFT JOIN orders o ON s.order_id = o.order_id
        LEFT JOIN user_accounts u ON o.user_id = u.user_id
        WHERE s.total_revenue IS NOT NULL
        GROUP BY s.order_id, s.sold_at, u.username, p.product_name  -- ✅ เพิ่ม GROUP BY product_name
        ORDER BY s.sold_at DESC
        LIMIT ? OFFSET ?;`,
        [limit, offset]
      );
      

      let totalPages = Math.ceil(totalOrders / limit); // คำนวณจำนวนหน้าทั้งหมด

      return {
        todaysSales: todaysSales.todaysSalesRevenue || 0,
        totalRevenue: totalRevenue.totalRevenue || 0,
        totalProducts: totalProducts.totalProducts || 0,
        totalSales: totalSales.totalSales || 0,
        bestSellers: bestSellers || [],
        recentOrders: recentOrders || [],
        pagination: {
          currentPage: page,
          totalPages: totalPages,
        },
        salesData: {
          weekly: {
            labels: weeklySales.map((row) => row.period),
            values: weeklySales.map((row) => row.revenue || 0),
          },
          monthly: {
            labels: monthlySales.map((row) => row.period),
            values: monthlySales.map((row) => row.revenue || 0),
          },
          yearly: {
            labels: yearlySales.map((row) => row.period),
            values: yearlySales.map((row) => row.revenue || 0),
          },
        },
      };
    } catch (error) {
      console.error("❌ Error fetching dashboard data:", error);
      throw error;
    }
  },
};

module.exports = Dashboard;
