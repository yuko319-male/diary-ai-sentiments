import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const scriptUrl = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;

    if (!scriptUrl) {
      return NextResponse.json({ error: 'Apps Script URL is missing' }, { status: 500 });
    }

    const response = await fetch(scriptUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      redirect: 'follow'
    });

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('text/html')) {
        return NextResponse.json({ 
            error: '구글 저장 실패 (HTML 응답)', 
            details: '배포 설정에서 [모든 사용자] 권한을 확인해 주세요.'
        }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Save proxy error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
