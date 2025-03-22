function loadCartItemCount(cartItemCountElementId = 'cart-item-count') {
    const cartItemCountElement = document.getElementById(cartItemCountElementId);
    if (cartItemCountElement) {
        fetch('/cart/count')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    cartItemCountElement.textContent = data.cartItemCount;
                } else {
                    console.error('Failed to load cart item count:', data.message);
                }
            })
            .catch(error => {
                console.error('Error loading cart item count:', error);
            });
    } else {
        console.error('Cart item count element not found.');
    }
}