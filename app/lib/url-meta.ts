export async function fetchUrlMeta(url: string) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SecondBrain/1.0)' },
      signal: AbortSignal.timeout(5000),
    })
    const html = await res.text()
    const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? ''
    const description = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i)?.[1]
      ?? html.match(/<meta[^>]+content="([^"]+)"[^>]+name="description"/i)?.[1]
      ?? ''
    const domain = new URL(url).hostname
    const favicon = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`
    return {
      title: title.trim(),
      description: description.trim(),
      domain,
      favicon,
      body: html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 2000),
    }
  } catch {
    const domain = new URL(url).hostname
    return {
      title: domain,
      description: '',
      domain,
      favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=32`,
      body: '',
    }
  }
}
