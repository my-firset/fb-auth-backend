const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false, error: 'MISSING_TOKEN' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', decoded.userId)
      .single();

    if (error || !profile) {
      return res.status(404).json({ success: false, error: 'USER_NOT_FOUND' });
    }

    const isExpired = new Date(profile.subscription_expiry) < new Date();
    const currentStatus = isExpired ? 'expired' : profile.subscription_status;

    return res.status(200).json({
      success: true,
      plan: currentStatus,
      expiry: profile.subscription_expiry
    });
  } catch (err) {
    return res.status(401).json({ success: false, error: 'INVALID_TOKEN' });
  }
};
  
