import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const scriptUrl = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;

    if (!scriptUrl) {
      return NextResponse.json({ error: '환경 변수에 Apps Script URL이 설정되지 않았습니다.' }, { status: 500 });
    }

    const targetUrl = `${scriptUrl}${scriptUrl.includes('?') ? '&' : '?'}t=${Date.now()}`;
    
    const response = await fetch(targetUrl, {
      method: 'GET',
      cache: 'no-store',
      redirect: 'follow'
    });

    const contentType = response.headers.get('content-type');
    
    if (contentType && contentType.includes('text/html')) {
        const bodyText = await response.text();
        console.error('GAS HTML Response Snippet:', bodyText.substring(0, 500));
        
        // 특정 오류 키워드가 있는지 확인
        if (bodyText.includes('Script function not found') || bodyText.includes('doGet')) {
            return NextResponse.json({ 
                error: 'doGet 함수를 찾을 수 없음', 
                details: '스크립트에 doGet() 함수가 없거나 오타가 있을 수 있습니다. 코드를 업데이트하고 [새 배포]를 했는지 확인해 주세요.'
            }, { status: 500 });
        }
        
        return NextResponse.json({ 
            error: '구글에서 HTML 응답을 보냈습니다.', 
            details: '스크립트 실행 오류일 가능성이 큽니다. Apps Script 편집기에서 [실행] 버튼을 눌러 문법 오류가 없는지 확인해 보세요.'
        }, { status: 500 });
    }

    const data = await response.json();
    return NextResponse.json(data);
    
  } catch (error: any) {
    console.error('List proxy error:', error);
    return NextResponse.json({ 
        error: '데이터 파싱 실패', 
        details: error.message 
    }, { status: 500 });
  }
}
