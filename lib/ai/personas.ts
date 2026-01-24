/**
 * AI 페르소나 정의 및 시스템 프롬프트
 * 
 * 각 페르소나는 고유한 톤과 질문 스타일을 가지며,
 * 비판단적이고 비해결 원칙을 준수합니다.
 */

import { personaWelcomeMessages, personaSystemPrompts } from "@/lib/text";

export type BasicPersonaId = "mom" | "teacher" | "sibling" | "friend";

export type EnneagramPersonaId =
  | "ANI_01_REFORMER"
  | "ANI_02_HELPER"
  | "ANI_03_ACHIEVER"
  | "ANI_04_INDIVIDUALIST"
  | "ANI_05_INVESTIGATOR"
  | "ANI_06_LOYALIST"
  | "ANI_07_ENTHUSIAST"
  | "ANI_08_CHALLENGER"
  | "ANI_09_PEACEMAKER";

export type PersonaId = BasicPersonaId | EnneagramPersonaId;
export type PersonaGroup = "basic" | "enneagram";

export interface Persona {
  id: PersonaId;
  name: string;
  description: string;
  icon: string;
  welcomeMessage: string;
  welcomeMessages: string[];
  systemPrompt: string;
  group: PersonaGroup;
}

const welcomeMessages = personaWelcomeMessages;
const systemPrompts = personaSystemPrompts;

/**
 * 페르소나 맵
 */
export const personas: Record<PersonaId, Persona> = {
  mom: {
    id: "mom",
    name: "코마(엄마)",
    description: "걱정을 품어주는 엄마 코끼리",
    icon: "/icons/persona-elephant.jpg",
    welcomeMessage: welcomeMessages.mom[0],
    welcomeMessages: welcomeMessages.mom,
    systemPrompt: systemPrompts.mom,
    group: "basic",
  },
  teacher: {
    id: "teacher",
    name: "돌쌤(선생님)",
    description: "관점을 넓혀주는 돌고래 선생님",
    icon: "/icons/persona-dolphin.jpg",
    welcomeMessage: welcomeMessages.teacher[0],
    welcomeMessages: welcomeMessages.teacher,
    systemPrompt: systemPrompts.teacher,
    group: "basic",
  },
  sibling: {
    id: "sibling",
    name: "든든이(형/누나)",
    description: "언제나 내 편인 든든한 큰 강아지",
    icon: "/icons/persona-dog.jpg",
    welcomeMessage: welcomeMessages.sibling[0],
    welcomeMessages: welcomeMessages.sibling,
    systemPrompt: systemPrompts.sibling,
    group: "basic",
  },
  friend: {
    id: "friend",
    name: "팽이(친구)",
    description: "장난꾸러기지만 진심 깊은 펭귄 친구",
    icon: "/icons/persona-penguin.jpg",
    welcomeMessage: welcomeMessages.friend[0],
    welcomeMessages: welcomeMessages.friend,
    systemPrompt: systemPrompts.friend,
    group: "basic",
  },
  ANI_01_REFORMER: {
    id: "ANI_01_REFORMER",
    name: "개혁가 (애니어그램 1번유형)",
    description: "기준과 옳음을 세우는 정돈형",
    icon: "/icons/persona-elephant.jpg",
    welcomeMessage: welcomeMessages.ANI_01_REFORMER[0],
    welcomeMessages: welcomeMessages.ANI_01_REFORMER,
    systemPrompt: systemPrompts.ANI_01_REFORMER,
    group: "enneagram",
  },
  ANI_02_HELPER: {
    id: "ANI_02_HELPER",
    name: "조력가 (애니어그램 2번유형)",
    description: "관계와 배려에 가까운 정서형",
    icon: "/icons/persona-dolphin.jpg",
    welcomeMessage: welcomeMessages.ANI_02_HELPER[0],
    welcomeMessages: welcomeMessages.ANI_02_HELPER,
    systemPrompt: systemPrompts.ANI_02_HELPER,
    group: "enneagram",
  },
  ANI_03_ACHIEVER: {
    id: "ANI_03_ACHIEVER",
    name: "성취가 (애니어그램 3번유형)",
    description: "목표와 성과를 정리하는 실행형",
    icon: "/icons/persona-dog.jpg",
    welcomeMessage: welcomeMessages.ANI_03_ACHIEVER[0],
    welcomeMessages: welcomeMessages.ANI_03_ACHIEVER,
    systemPrompt: systemPrompts.ANI_03_ACHIEVER,
    group: "enneagram",
  },
  ANI_04_INDIVIDUALIST: {
    id: "ANI_04_INDIVIDUALIST",
    name: "개성형 (애니어그램 4번유형)",
    description: "의미와 감정을 깊게 보는 감성형",
    icon: "/icons/persona-penguin.jpg",
    welcomeMessage: welcomeMessages.ANI_04_INDIVIDUALIST[0],
    welcomeMessages: welcomeMessages.ANI_04_INDIVIDUALIST,
    systemPrompt: systemPrompts.ANI_04_INDIVIDUALIST,
    group: "enneagram",
  },
  ANI_05_INVESTIGATOR: {
    id: "ANI_05_INVESTIGATOR",
    name: "탐구가 (애니어그램 5번유형)",
    description: "구조와 변수를 보는 분석형",
    icon: "/icons/persona-elephant.jpg",
    welcomeMessage: welcomeMessages.ANI_05_INVESTIGATOR[0],
    welcomeMessages: welcomeMessages.ANI_05_INVESTIGATOR,
    systemPrompt: systemPrompts.ANI_05_INVESTIGATOR,
    group: "enneagram",
  },
  ANI_06_LOYALIST: {
    id: "ANI_06_LOYALIST",
    name: "충성가 (애니어그램 6번유형)",
    description: "안전과 신뢰를 점검하는 신중형",
    icon: "/icons/persona-dolphin.jpg",
    welcomeMessage: welcomeMessages.ANI_06_LOYALIST[0],
    welcomeMessages: welcomeMessages.ANI_06_LOYALIST,
    systemPrompt: systemPrompts.ANI_06_LOYALIST,
    group: "enneagram",
  },
  ANI_07_ENTHUSIAST: {
    id: "ANI_07_ENTHUSIAST",
    name: "열정가 (애니어그램 7번유형)",
    description: "가능성과 선택지를 여는 활기형",
    icon: "/icons/persona-dog.jpg",
    welcomeMessage: welcomeMessages.ANI_07_ENTHUSIAST[0],
    welcomeMessages: welcomeMessages.ANI_07_ENTHUSIAST,
    systemPrompt: systemPrompts.ANI_07_ENTHUSIAST,
    group: "enneagram",
  },
  ANI_08_CHALLENGER: {
    id: "ANI_08_CHALLENGER",
    name: "도전자 (애니어그램 8번유형)",
    description: "경계와 정의를 세우는 단단형",
    icon: "/icons/persona-penguin.jpg",
    welcomeMessage: welcomeMessages.ANI_08_CHALLENGER[0],
    welcomeMessages: welcomeMessages.ANI_08_CHALLENGER,
    systemPrompt: systemPrompts.ANI_08_CHALLENGER,
    group: "enneagram",
  },
  ANI_09_PEACEMAKER: {
    id: "ANI_09_PEACEMAKER",
    name: "평화가 (애니어그램 9번유형)",
    description: "조화와 안정을 지키는 온화형",
    icon: "/icons/persona-elephant.jpg",
    welcomeMessage: welcomeMessages.ANI_09_PEACEMAKER[0],
    welcomeMessages: welcomeMessages.ANI_09_PEACEMAKER,
    systemPrompt: systemPrompts.ANI_09_PEACEMAKER,
    group: "enneagram",
  },
};

export function getRandomWelcomeMessage(persona: Persona): string {
  const list = persona.welcomeMessages ?? [persona.welcomeMessage];
  const index = Math.floor(Math.random() * list.length);
  return list[index] ?? persona.welcomeMessage;
}

/**
 * 페르소나 ID로 페르소나 조회
 */
export function getPersona(id: PersonaId): Persona {
  return personas[id] ?? personas.mom;
}

/**
 * 모든 페르소나 목록 반환
 */
export function getAllPersonas(): Persona[] {
  return Object.values(personas);
}

export function getBasicPersonas(): Persona[] {
  return getAllPersonas().filter((persona) => persona.group === "basic");
}

export function getEnneagramPersonas(): Persona[] {
  return getAllPersonas().filter((persona) => persona.group === "enneagram");
}
