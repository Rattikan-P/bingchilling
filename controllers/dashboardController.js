const Dashboard = require('../models/dashboard');

exports.getDashboard = async (req, res) => {
  if (!req.session.admin) {
    return res.redirect("/login");
  }

  let page = parseInt(req.query.page) || 1; // ✅ ใช้ page จาก query
  let limit = 10; 

  try {
    const stats = await Dashboard.getStats(page, limit); // ✅ ต้องส่ง page, limit ไปด้วย

    res.render('dashboard', {
      admin: req.session.admin,
      cards: [
        { title: "Today's Sales", icon: "mdi:cart", value: `฿ ${stats.todaysSales}` },
        { title: "Total Revenue", icon: "mdi:currency-usd", value: `฿ ${stats.totalRevenue}` },
        { title: "Total Products", icon: "mdi:shopping-outline", value: `${stats.totalProducts} items` },
        { title: "Completed Orders", icon: "mdi:package-variant-closed", value: `${stats.totalSales} orders` }
      ],
      bestSellers: stats.bestSellers,
      recentOrders: stats.recentOrders,
      pagination: stats.pagination, 
      salesData: stats.salesData,
      currentPage: page // ✅ ส่ง currentPage กลับไปให้ View
    });
  } catch (error) {
    console.error("Dashboard data loading failed:", error);
    res.status(500).send("Dashboard data loading failed.");
  }
};
