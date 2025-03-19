const db = require('../config/db');

class ShippingMethod {
  static async getShippingPriceByName(shippingName) {
    try {
      const [rows] = await db.query('SELECT shipping_price FROM webstore_db.shipping_methods WHERE shipping_name = ?', [shippingName]);
      if (rows.length > 0) {
        return parseFloat(rows[0].shipping_price);
      }
      return null;
    } catch (error) {
      console.error('Error fetching shipping price:', error);
      throw error;
    }
  }
}

module.exports = ShippingMethod;