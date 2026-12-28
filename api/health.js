import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  const supabaseUrl =
    process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  const supabaseKey =
    process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({
      ok: false,
      error: 'Missing Supabase environment variables',
    })
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey)
    const { error } = await supabase
      .from('categories')
      .select('id')
      .limit(1)

    if (error) {
      return res.status(500).json({
        ok: false,
        error: error.message,
      })
    }

    res.setHeader('Cache-Control', 'no-store')
    return res.status(200).json({
      ok: true,
      service: 'umt-campus-mart',
      supabase: 'alive',
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Health check failed',
    })
  }
}
