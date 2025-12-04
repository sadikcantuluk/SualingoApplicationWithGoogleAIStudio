
export interface PronunciationIssue {
  word: string;
  issue: string;
}

export interface Example {
  word: string;
  expected_pron: string;
  user_pron: string;
}

export interface EvaluationResponse {
  tts_audio?: string; // Base64 audio
  evaluation: {
    score: number;
    issues: string[];
    examples: Example[];
    tips: string;
    repetition_suggestions: string[];
    message: string;
  };
}

export interface Sentence {
  text: string;
  translation: string;
}

export enum Gender {
  Male = 'Male',
  Female = 'Female'
}

export const DEFAULT_SENTENCES: Record<string, Sentence[]> = {
  Spanish: [
    { text: "Hola, ¿cómo estás?", translation: "Hello, how are you?" },
    { text: "Me gustaría un café, por favor.", translation: "I would like a coffee, please." },
    { text: "¿Dónde está la biblioteca?", translation: "Where is the library?" },
    { text: "¿Cuánto cuesta esto?", translation: "How much does this cost?" },
    { text: "No hablo español muy bien.", translation: "I don't speak Spanish very well." },
    { text: "¿Puede ayudarme, por favor?", translation: "Can you help me, please?" },
  ],
  French: [
    { text: "Bonjour, comment ça va ?", translation: "Hello, how are you?" },
    { text: "Je voudrais un croissant.", translation: "I would like a croissant." },
    { text: "Où est la gare ?", translation: "Where is the train station?" },
    { text: "Combien ça coûte ?", translation: "How much does it cost?" },
    { text: "Je ne parle pas français couramment.", translation: "I don't speak French fluently." },
    { text: "Pouvez-vous m'aider ?", translation: "Can you help me?" },
  ],
  English: [
    { text: "Hello, how are you doing today?", translation: "Hola, ¿cómo estás hoy?" },
    { text: "I am learning to speak fluently.", translation: "Estoy aprendiendo a hablar con fluidez." },
    { text: "What time is it?", translation: "¿Qué hora es?" },
    { text: "I would like to order some food.", translation: "Me gustaría pedir algo de comida." },
    { text: "Thank you very much for your help.", translation: "Muchas gracias por tu ayuda." },
    { text: "Where can I find a good restaurant?", translation: "¿Dónde puedo encontrar un buen restaurante?" },
  ],
  Turkish: [
    { text: "Merhaba, nasılsın?", translation: "Hello, how are you?" },
    { text: "Bir kahve alabilir miyim lütfen?", translation: "Can I have a coffee please?" },
    { text: "Bugün hava çok güzel.", translation: "The weather is very nice today." },
    { text: "Bu ne kadar?", translation: "How much is this?" },
    { text: "Türkçe çok iyi konuşamıyorum.", translation: "I can't speak Turkish very well." },
    { text: "Bana yardım edebilir misiniz?", translation: "Can you help me?" },
  ]
};
