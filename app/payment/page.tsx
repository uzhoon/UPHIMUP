import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function PaymentPage() {
  const packages = [
    {
      id: "p1",
      title: "차분한 시작",
      sessions: "3 세션",
      price: "₩4,900",
      note: "가볍게 시작하기",
      highlighted: false,
    },
    {
      id: "p2",
      title: "편안한 흐름",
      sessions: "8 세션",
      price: "₩11,900",
      note: "가장 많이 선택",
      highlighted: true,
    },
    {
      id: "p3",
      title: "천천한 여정",
      sessions: "15 세션",
      price: "₩19,900",
      note: "여유 있게 이어가기",
      highlighted: false,
    },
  ];

  const history = [
    {
      id: "h1",
      label: "충전",
      detail: "편안한 흐름",
      date: "오늘 · 10:20",
      amount: "+8 세션",
    },
    {
      id: "h2",
      label: "사용",
      detail: "조용한 질문자",
      date: "어제 · 21:10",
      amount: "-1 세션",
    },
    {
      id: "h3",
      label: "사용",
      detail: "따뜻한 공감자",
      date: "2일 전 · 20:45",
      amount: "-1 세션",
    },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-slate-900 via-indigo-950 to-black text-slate-100">
      <main className="flex flex-1 flex-col px-4 py-16 sm:px-6 lg:px-10 animate-in fade-in duration-500">
        <section className="mx-auto w-full max-w-5xl space-y-10">
          <header className="space-y-3">
            <Badge variant="secondary" className="uppercase">
              크레딧
            </Badge>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
              필요한 만큼만, 조용히 이어가기
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              크레딧은 메시지 단위가 아닌 세션 단위로 차감됩니다. 보호
              구간에서는 크레딧이 줄지 않아요.
            </p>
          </header>

          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <Card className="space-y-4 bg-slate-900/60 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase text-slate-400">현재 잔액</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-100">
                    6 세션
                  </p>
                </div>
                <Badge variant="secondary">보호 구간 중</Badge>
              </div>
              <p className="text-sm text-slate-300">
                오늘은 차분한 속도로 대화를 이어갈 수 있어요.
              </p>
              <Button variant="outline">잔액 자세히 보기</Button>
            </Card>

            <Card className="space-y-4 bg-slate-900/50 p-6">
              <h2 className="text-lg font-semibold text-slate-100">
                결제 진행 중
              </h2>
              <p className="text-sm text-slate-300">
                결제를 처리하고 있어요. 잠시만 기다려 주세요.
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-slate-300/70" />
                처리 중이에요.
              </div>
              <Button variant="ghost" size="sm">
                취소하기
              </Button>
            </Card>
          </div>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-100">
              크레딧 패키지
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {packages.map((pkg) => (
                <Card
                  key={pkg.id}
                  className={`space-y-3 p-5 ${
                    pkg.highlighted
                      ? "bg-indigo-900/40"
                      : "bg-slate-900/60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-300">{pkg.title}</p>
                    {pkg.highlighted && (
                      <Badge variant="secondary">추천</Badge>
                    )}
                  </div>
                  <p className="text-2xl font-semibold text-slate-100">
                    {pkg.sessions}
                  </p>
                  <p className="text-sm text-slate-400">{pkg.note}</p>
                  <p className="text-base font-semibold text-slate-100">
                    {pkg.price}
                  </p>
                  <Button variant="outline" size="sm">
                    선택하기
                  </Button>
                </Card>
              ))}
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <Card className="space-y-3 p-6">
              <h3 className="text-lg font-semibold text-slate-100">
                결제 완료
              </h3>
              <p className="text-sm text-slate-300">
                충전이 완료되었어요. 지금부터 천천히 대화를 이어가면 돼요.
              </p>
              <Button variant="outline" size="sm">
                대화로 돌아가기
              </Button>
            </Card>
            <Card className="space-y-3 p-6">
              <h3 className="text-lg font-semibold text-slate-100">
                결제 실패
              </h3>
              <p className="text-sm text-slate-300">
                결제가 완료되지 않았어요. 다시 시도해도 괜찮아요.
              </p>
              <Button variant="ghost" size="sm">
                다시 시도
              </Button>
            </Card>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-100">
              사용 내역
            </h2>
            <Card className="space-y-3 p-6">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border-b border-white/5 pb-3 last:border-b-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm text-slate-100">
                      {item.label} · {item.detail}
                    </p>
                    <p className="text-xs text-slate-400">{item.date}</p>
                  </div>
                  <p className="text-sm text-slate-200">{item.amount}</p>
                </div>
              ))}
            </Card>
          </section>
        </section>
      </main>
    </div>
  );
}
