import { Programme, ProgrammeDay } from '../types/programme';

export const claudeService = {
  generateProgramme: async (
    answers: Record<string, any>,
  ): Promise<{ data?: Programme; days?: ProgrammeDay[]; error?: string }> => {
    console.log('[ClaudeService] Démarrage génération avec:', answers);
    return new Promise((resolve) => {
      setTimeout(() => {
        const progId = 'prog-' + Date.now();
        console.log('[ClaudeService] Résolution avec ID:', progId);
        
        const mockProgramme: Programme = {
          id: progId,
          voyageId: 'v-' + Date.now(),
          isGenerated: true,
          totalBudgetApprox: 1800,
          generalTips: [
            'Prenez toujours un peu de monnaie locale.',
            'Pensez à une carte de transport.',
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const mockDays: ProgrammeDay[] = [
          {
            id: 'day-1',
            programmeId: mockProgramme.id,
            dayNumber: 1,
            city: answers.destination || 'Tokyo',
            title: 'Arrivée et découverte',
            date: new Date().toISOString(),
            activities: [
              {
                title: 'Check-in Hôtel',
                timeEstimate: '14:00 - 15:00',
                description: "Installation à l'hôtel",
                location: 'Centre-ville',
                bookingRequired: true,
                priceApprox: 0,
              },
              {
                title: 'Balade',
                timeEstimate: '16:00 - 19:00',
                description: 'Premiers pas dans la ville',
                location: 'Quartier historique',
                bookingRequired: false,
                priceApprox: 0,
              },
            ],
            accommodation: {
              name: 'Hotel Central',
              address: '123 Main St',
              checkInTime: '14:00',
              checkOutTime: '11:00',
              description: 'Hôtel 4 étoiles bien situé',
            },
            restaurants: [
              {
                name: 'Restaurant Local',
                mealType: 'dinner',
                budgetCategory: '$$',
                cuisineType: 'Spécialité locale',
                address: '456 Food St',
                mustTry: 'Le plat signature',
              },
            ],
            dailyBudgetApprox: 150,
            iaNotes: "Prévoyez d'arriver tôt pour éviter la foule.",
            photoSuggestionUrl:
              'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=500&q=80',
          },
        ];

        resolve({ data: mockProgramme, days: mockDays });
      }, 2000); // Simulate network delay
    });
  },
};
