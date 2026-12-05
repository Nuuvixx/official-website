import { ImageResponse } from 'next/og';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    
    // ?title=<title>
    const title = searchParams.has('title')
      ? searchParams.get('title')?.slice(0, 100)
      : 'Intelligent software that ships';

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'center',
            backgroundColor: '#17151d',
            padding: '80px',
          }}
        >
          <div style={{ display: 'flex', borderTop: '3px solid #ffbe73', paddingTop: 18, marginBottom: 45, color: '#ffbe73', fontSize: 32, fontWeight: 600 }}>Nuuvixx</div>

          <div
            style={{
              display: 'flex',
              fontSize: 64,
              fontFamily: 'sans-serif',
              fontWeight: 'bold',
              color: '#f4f0e8',
              lineHeight: 1.2,
              marginBottom: '20px',
              maxWidth: '1010px',
            }}
          >
            {title}
          </div>
          
          <div
            style={{
              display: 'flex',
              fontSize: 32,
              fontFamily: 'sans-serif',
              color: '#cfc3d5',
            }}
          >
            Software engineering studio and open agent infrastructure
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch {
    console.warn('[Social image] Rendering failed.');
    return new Response(`Failed to generate the image`, {
      status: 500,
    });
  }
}
