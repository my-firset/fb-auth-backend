const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { pairCode } = req.body;
  if (!pairCode) return res.status(400).json({ success: false, error: 'MISSING_CODE' });

  const { data: codeData, error: codeErr } = await supabase
    .from('pairing_codes')
    .select('*')
    .eq('code', pairCode)
    .eq('status', 'pending')
    .gt('expires_at', new Date().toISOString())
    .single();

  if (codeErr || !codeData) {
    return res.status(400).json({ success: false, error: 'INVALID_OR_EXPIRED_CODE' });
  }

  await supabase.from('pairing_codes').update({ status: 'used' }).eq('id', codeData.id);

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', codeData.user_id)
    .single();

  if (profErr || !profile) {
    return res.status(404).json({ success: false, error: 'USER_NOT_FOUND' });
  }

  const token = jwt.sign(
    { userId: profile.id, email: profile.email },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );

  return res.status(200).json({
    success: true,
    token,
    plan: profile.subscription_status
  });
};
    
