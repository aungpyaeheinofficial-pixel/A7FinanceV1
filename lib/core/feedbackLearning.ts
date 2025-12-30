// ===================================================================
// CORE LOGIC 4: FEEDBACK LEARNING SYSTEM
// ===================================================================

export interface Feedback {
  query: string;
  response: string;
  rating: 1 | 2 | 3 | 4 | 5;
  wasHelpful: boolean;
  timestamp?: Date;
  userId?: string;
  metadata?: Record<string, any>;
}

export interface LowPerformingQuery {
  query: string;
  avgRating: number;
  count: number;
  helpfulPercentage: number;
}

export class FeedbackLearningSystem {
  private groqApiKey: string;
  private feedbackHistory: Feedback[] = [];
  private improvementThreshold: number = 2; // Minimum low ratings to trigger improvement
  private minFeedbackCount: number = 2; // Minimum feedbacks needed for improvement

  constructor(apiKey: string) {
    this.groqApiKey = apiKey;
  }

  // Record feedback
  recordFeedback(feedback: Feedback): void {
    const feedbackWithTimestamp: Feedback = {
      ...feedback,
      timestamp: feedback.timestamp || new Date(),
    };
    
    this.feedbackHistory.push(feedbackWithTimestamp);

    // If poor feedback, trigger improvement
    if (!feedback.wasHelpful || feedback.rating <= 2) {
      this.triggerImprovement(feedback.query).catch((error) => {
        console.error('Error triggering improvement:', error);
      });
    }
  }

  // Get all feedback history
  getFeedbackHistory(): Feedback[] {
    return [...this.feedbackHistory];
  }

  // Analyze patterns in poor-performing queries
  getLowPerformingQueries(): LowPerformingQuery[] {
    const queryMap = new Map<string, { ratings: number[]; helpful: boolean[] }>();

    // Group by similar queries (first 30 chars, lowercased)
    for (const fb of this.feedbackHistory) {
      const key = fb.query.substring(0, 50).toLowerCase().trim();
      
      if (!queryMap.has(key)) {
        queryMap.set(key, { ratings: [], helpful: [] });
      }

      const entry = queryMap.get(key)!;
      entry.ratings.push(fb.rating);
      entry.helpful.push(fb.wasHelpful);
    }

    // Calculate averages and percentages
    const results: LowPerformingQuery[] = [];

    queryMap.forEach((value, key) => {
      const avgRating = value.ratings.reduce((a, b) => a + b, 0) / value.ratings.length;
      const helpfulCount = value.helpful.filter(h => h).length;
      const helpfulPercentage = (helpfulCount / value.helpful.length) * 100;
      
      // Include if low rating or low helpful percentage
      if (avgRating < 3 || helpfulPercentage < 50) {
        results.push({
          query: key,
          avgRating: Math.round(avgRating * 10) / 10,
          count: value.ratings.length,
          helpfulPercentage: Math.round(helpfulPercentage * 10) / 10,
        });
      }
    });

    return results.sort((a, b) => a.avgRating - b.avgRating);
  }

  // Get statistics
  getStatistics(): {
    totalFeedback: number;
    averageRating: number;
    helpfulPercentage: number;
    lowPerformingCount: number;
  } {
    if (this.feedbackHistory.length === 0) {
      return {
        totalFeedback: 0,
        averageRating: 0,
        helpfulPercentage: 0,
        lowPerformingCount: 0,
      };
    }

    const totalRating = this.feedbackHistory.reduce((sum, fb) => sum + fb.rating, 0);
    const helpfulCount = this.feedbackHistory.filter(fb => fb.wasHelpful).length;
    const lowPerforming = this.getLowPerformingQueries();

    return {
      totalFeedback: this.feedbackHistory.length,
      averageRating: Math.round((totalRating / this.feedbackHistory.length) * 10) / 10,
      helpfulPercentage: Math.round((helpfulCount / this.feedbackHistory.length) * 100 * 10) / 10,
      lowPerformingCount: lowPerforming.length,
    };
  }

  // Automatically improve content for poor queries
  private async triggerImprovement(query: string): Promise<void> {
    // Check if multiple users reported poor quality
    const similar = this.feedbackHistory.filter(
      fb => {
        const queryPrefix = query.substring(0, 30).toLowerCase();
        const fbPrefix = fb.query.substring(0, 30).toLowerCase();
        return fbPrefix.includes(queryPrefix) || queryPrefix.includes(fbPrefix);
      }
    ).filter(fb => !fb.wasHelpful || fb.rating <= 2);

    if (similar.length >= this.minFeedbackCount) {
      await this.generateImprovedContent(query);
    }
  }

  // Generate improved content using Groq
  private async generateImprovedContent(query: string): Promise<string> {
    try {
      // Use LangChain Groq integration
      const { ChatGroq } = await import('@langchain/groq');
      const { HumanMessage, SystemMessage } = await import('@langchain/core/messages');

      const groq = new ChatGroq({
        apiKey: this.groqApiKey,
        modelName: 'llama-3.3-70b-versatile',
        temperature: 0.5,
      });

      const prompt = `Users are unsatisfied with answers to: "${query}"

Create comprehensive documentation in Myanmar language covering:
1. Clear explanation of the topic
2. CBM regulations and policies (if applicable)
3. Practical examples for SMEs
4. Step-by-step guidance
5. Common pitfalls to avoid
6. Relevant Myanmar financial context

Write 500-800 words. Format as structured, easy-to-read content.`;

      const response = await groq.invoke([
        new SystemMessage('You are a Myanmar financial expert. Write clear, comprehensive documentation.'),
        new HumanMessage(prompt)
      ]);

      const improvedContent = response.content as string;
      
      // This should be added to knowledge base
      console.log('📝 Improved content generated for:', query.substring(0, 50));
      console.log('Content preview:', improvedContent.substring(0, 200));
      
      // Return for potential storage
      return improvedContent;
    } catch (error: any) {
      console.error('Error generating improved content:', error);
      throw error;
    }
  }

  // Export feedback data
  exportFeedback(format: 'json' | 'csv' = 'json'): string {
    if (format === 'json') {
      return JSON.stringify(this.feedbackHistory, null, 2);
    } else {
      // CSV format
      const headers = ['query', 'rating', 'wasHelpful', 'timestamp'];
      const rows = this.feedbackHistory.map(fb => [
        `"${fb.query.replace(/"/g, '""')}"`,
        fb.rating,
        fb.wasHelpful,
        fb.timestamp?.toISOString() || ''
      ]);
      
      return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    }
  }
}


