// Cloudflare Worker - Serverless Video Extraction
// Deploy at: workers.cloudflare.com (100% FREE)

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request))
})

async function handleRequest(request) {
  // Handle CORS
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    })
  }

  try {
    const { url } = await request.json()
    
    if (!url) {
      return jsonResponse({ error: 'URL is required' }, 400)
    }

    // Detect platform
    const platform = detectPlatform(url)
    
    // Extract video based on platform
    let videoInfo
    
    switch (platform) {
      case 'instagram':
        videoInfo = await extractInstagram(url)
        break
      case 'tiktok':
        videoInfo = await extractTikTok(url)
        break
      case 'twitter':
        videoInfo = await extractTwitter(url)
        break
      case 'facebook':
        videoInfo = await extractFacebook(url)
        break
      default:
        return jsonResponse({ error: 'Platform not supported' }, 400)
    }

    return jsonResponse(videoInfo)
    
  } catch (error) {
    return jsonResponse({ error: error.message }, 500)
  }
}

function detectPlatform(url) {
  if (url.includes('instagram.com')) return 'instagram'
  if (url.includes('tiktok.com')) return 'tiktok'
  if (url.includes('twitter.com') || url.includes('x.com')) return 'twitter'
  if (url.includes('facebook.com')) return 'facebook'
  return 'unknown'
}

async function extractInstagram(url) {
  // Use Instagram's oEmbed API (public, no auth needed)
  const oembedUrl = `https://graph.facebook.com/v18.0/instagram_oembed?url=${encodeURIComponent(url)}&access_token=YOUR_FB_APP_TOKEN`
  
  // Alternative: Direct scraping (simplified)
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  })
  
  const html = await response.text()
  
  // Extract video URL from meta tags
  const videoUrlMatch = html.match(/"video_url":"([^"]+)"/)
  const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/)
  const thumbnailMatch = html.match(/<meta property="og:image" content="([^"]+)"/)
  
  if (!videoUrlMatch) {
    throw new Error('Could not extract video URL')
  }
  
  return {
    title: titleMatch ? titleMatch[1] : 'Instagram Video',
    platform: 'Instagram',
    thumbnail: thumbnailMatch ? thumbnailMatch[1] : null,
    qualities: {
      'Best': videoUrlMatch[1].replace(/\\u0026/g, '&')
    },
    audio_url: null,
    duration: null
  }
}

async function extractTikTok(url) {
  // TikTok uses oEmbed
  const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`
  
  const response = await fetch(oembedUrl)
  const data = await response.json()
  
  // Get actual video URL (TikTok requires additional scraping)
  const videoResponse = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0'
    }
  })
  
  const html = await videoResponse.text()
  const videoMatch = html.match(/"downloadAddr":"([^"]+)"/)
  
  return {
    title: data.title || 'TikTok Video',
    platform: 'TikTok',
    thumbnail: data.thumbnail_url,
    qualities: {
      'Best': videoMatch ? videoMatch[1].replace(/\\u0026/g, '&') : null
    },
    audio_url: null,
    duration: null
  }
}

async function extractTwitter(url) {
  // Twitter video extraction requires their API
  // For now, return placeholder
  // You'd need to implement Twitter API v2 integration
  
  return {
    title: 'Twitter Video',
    platform: 'Twitter',
    thumbnail: null,
    qualities: {
      'Best': 'https://video.twimg.com/...' // Requires proper extraction
    },
    audio_url: null,
    duration: null
  }
}

async function extractFacebook(url) {
  // Facebook requires Graph API
  return {
    title: 'Facebook Video',
    platform: 'Facebook',
    thumbnail: null,
    qualities: {
      'Best': url // Simplified
    },
    audio_url: null,
    duration: null
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    }
  })
}
