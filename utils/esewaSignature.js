const crypto = require('crypto');

/**
 * Generate eSewa v2 signature
 * Format required by eSewa:
 *   total_amount=VALUE,transaction_uuid=VALUE,product_code=VALUE
 */
const generateESewaSignature = (params, secretKey) => {
  const signedFields = ['total_amount', 'transaction_uuid', 'product_code'];

  if (!secretKey || secretKey.trim() === '') {
    throw new Error('ESEWA_SECRET_KEY is missing');
  }

  // Validate required fields
  for (const field of signedFields) {
    if (!params[field] || params[field].toString().trim() === '') {
      throw new Error(`Missing required signature field: ${field}`);
    }
  }

  // Build v2 message: key=value pairs
  const message = signedFields
    .map(field => `${field}=${params[field]}`)
    .join(',');

  console.log('eSewa v2 signing message:', message);

  // HMAC-SHA256 → Base64
  const hmac = crypto.createHmac('sha256', secretKey);
  hmac.update(message);
  const signature = hmac.digest('base64');

  return {
    signature,
    signed_field_names: signedFields.join(','),
  };
};

/**
 * Verify eSewa v2 callback signature
 */
const verifyESewaSignature = (responseData, secretKey) => {
  try {
    const { signature, signed_field_names } = responseData;

    if (!secretKey || secretKey.trim() === '') {
      console.error('Missing secret key');
      return false;
    }

    if (!signature || !signed_field_names) {
      console.error('Missing signature or signed_field_names in response');
      return false;
    }

    const fields = signed_field_names.split(',');

    // Build verification message: key=value,key=value,...
    const message = fields
      .map(field => {
        if (!responseData[field]) {
          console.error(`Missing field in response payload: ${field}`);
          return '';
        }
        return `${field}=${responseData[field].toString().trim()}`;
      })
      .join(',');

    console.log('eSewa verification message:', message);

    const hmac = crypto.createHmac('sha256', secretKey);
    hmac.update(message);
    const expectedSignature = hmac.digest('base64');

    console.log('Expected Signature:', expectedSignature);
    console.log('Received Signature:', signature);

    return signature === expectedSignature;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
};

// ✅ Correct export of both functions
module.exports = {
  generateESewaSignature,
  verifyESewaSignature
};
