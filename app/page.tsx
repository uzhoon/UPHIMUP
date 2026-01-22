import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Home() {
  const personas = [
    {
      id: "quiet",
      title: "코마(엄마)",
      description: "걱정을 들어주는 코끼리",
      icon: "https://unpkg.com/lucide-static/icons/elephant.svg",
    },
    {
      id: "warm",
      title: "돌쌤(선생님)",
      description: "지혜로운 돌고래 선생님",
      icon: "https://unpkg.com/lucide-static/icons/dolphin.svg",
    },
    {
      id: "gentle",
      title: "든든이(형누나)",
      description: "언제나 내편인 큰 강아지",
      icon: "https://unpkg.com/lucide-static/icons/dog.svg",
    },
    {
      id: "clear",
      title: "팽이(친구)",
      description: "내 이야기를 잘 들어주는 펭귄",
      icon: "https://unpkg.com/lucide-static/icons/penguin.svg",
    },
  ];

  const messages = [
    {
      id: "m1",
      role: "assistant",
      text: "오늘 하루는 어떤 마음으로 시작했나요?",
      time: "09:12",
    },
    {
      id: "m2",
      role: "user",
      text: "조금 불안했는데, 이제는 천천히 정리해보려고요.",
      time: "09:13",
    },
    {
      id: "m3",
      role: "assistant",
      text: "그 마음을 그대로 두고, 불안이 어디에서 시작됐는지 같이 살펴볼까요?",
      time: "09:14",
    },
  ];

  const sessions = {
    today: [
      {
        id: "s1",
        title: "불안한 마음 정리",
        summary: "호흡이 가빠질 때 생각하는 것들",
        persona: "조용한 질문자",
        time: "09:10",
        active: true,
      },
    ],
    yesterday: [
      {
        id: "s2",
        title: "시험 전 긴장",
        summary: "마음을 진정시키는 루틴",
        persona: "따뜻한 공감자",
        time: "21:30",
      },
    ],
    lastWeek: [
      {
        id: "s3",
        title: "친구와의 거리",
        summary: "대화가 어색해진 이유",
        persona: "느긋한 동행자",
        time: "수요일",
      },
      {
        id: "s4",
        title: "진로 고민",
        summary: "어떤 선택이 나답게 느껴질까",
        persona: "맑은 탐색자",
        time: "월요일",
      },
    ],
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <main className="flex flex-1 flex-col px-4 py-10 sm:px-6 lg:px-10 animate-in fade-in duration-500">
        <section className="mx-auto w-full max-w-6xl space-y-10">
          <header className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              버티고 있었다고 생각했는데,
              <br />
              어쩌면 누군가에게 업혀 있었을지도 몰라
            </h1>
            <p className="mt-3 text-base text-muted-foreground sm:text-lg">
              오늘 어떤 대화를 시작해 볼까요?
            </p>
          </header>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {personas.map((persona) => (
              <Button
                key={persona.id}
                variant="ghost"
                className="group h-full flex-col items-center gap-3 rounded-3xl border border-border bg-card p-6 text-center shadow-soft transition-all duration-300 hover:-translate-y-1 hover:bg-card hover:shadow-soft-lg focus-visible:ring-2 focus-visible:ring-primary/40"
                asChild
                aria-label={`${persona.title} 선택`}
              >
                <Link href={`/chat?persona=${persona.id}`}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-muted text-primary">
                    <Image
                      src={persona.icon}
                      alt={`${persona.title} 아이콘`}
                      width={28}
                      height={28}
                      className="h-7 w-7 object-contain"
                    />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-card-foreground">
                      {persona.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {persona.description}
                    </p>
                  </div>
                </Link>
              </Button>
            ))}
          </section>

          <p className="text-center text-xs text-muted-foreground">
            모든 선택은 언제든지 변경할 수 있으며, 판단 없는 대화를 지향합니다.
          </p>
          <div className="flex justify-center">
            <Button asChild variant="outline" size="sm">
              <Link href="/chat?resume=1">기존 대화 이어가기</Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
