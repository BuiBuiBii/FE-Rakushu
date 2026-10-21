export interface JapanesePartOfSpeechResponse {
    id: string;
    code: string | null;
    name: string | null;
    japaneseName: string | null;
    description: string | null;
}

export interface CreateJapanesePartOfSpeechRequest {
    code: string | null;
    name: string | null;
    japaneseName: string | null;
    description: string | null;
}

export interface UpdateJapanesePartOfSpeechRequest {
    name: string | null;
    japaneseName: string | null;
    description: string | null;
}