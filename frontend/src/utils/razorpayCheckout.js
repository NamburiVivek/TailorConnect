let scriptPromise = null;

export function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export async function openRazorpayCheckout({
  keyId,
  orderId,
  amountPaise,
  currency = 'INR',
  customerName,
  customerEmail,
  customerPhone,
  description,
}) {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: keyId,
      amount: amountPaise,
      currency,
      name: 'SHAPE — Made to Measure',
      description,
      order_id: orderId,
      prefill: {
        name: customerName || '',
        email: customerEmail || '',
        contact: customerPhone || '',
      },
      theme: { color: '#00131E' },
      handler(response) {
        resolve({ status: 'captured', response });
      },
      modal: {
        ondismiss() {
          resolve({ status: 'dismissed' });
        },
      },
    });

    rzp.on('payment.failed', (failure) => {
      reject(new Error(failure?.error?.description || 'Payment failed at Razorpay gateway.'));
    });

    rzp.open();
  });
}
