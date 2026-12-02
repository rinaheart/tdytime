import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { ExamData, ExamSession } from '../exam/exam.types';
import { STORAGE_KEYS } from '../config/constants';
import { createAtomicStore } from './createAtomicStore';

interface ExamState {
    data: ExamData | null;
    isInitialized: boolean;
    
    // Actions
    setExamData: (teacherName: string, sessions: ExamSession[]) => void;
    restoreExamData: (data: ExamData | null) => void;
    clearExamData: () => void;
}

export const useExamStore = createAtomicStore(
    create<ExamState>()(
        persist(
            (set) => ({
                data: null,
                isInitialized: false,

                setExamData: (teacherName, sessions) => {
                    set({
                        data: {
                            teacherName,
                            sessions,
                            updatedAt: Date.now(),
                        },
                        isInitialized: true,
                    });
                },

                restoreExamData: (data) => {
                    set({ data, isInitialized: true });
                },

                clearExamData: () => {
                    set({ data: null, isInitialized: true });
                },
            }),
            {
                name: STORAGE_KEYS.examStorage,
                storage: createJSONStorage(() => localStorage),
                onRehydrateStorage: () => (state) => {
                    if (state) state.isInitialized = true;
                },
            }
        )
    )
);
