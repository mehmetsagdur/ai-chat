import { ToolExecution } from '../strategies/completion/types.js';
import { logger } from '../core/logger/index.js';

export class ToolService {
    private readonly weatherKeywords = ['weather', 'hava', 'temperature', 'sicaklik'];
    private readonly LOCATION_PATTERNS = [
        /(?:in|for|at)\s+([a-zA-Z\u00C0-\u024F]+)/i, // English prepositions
        /([a-zA-Z\u00C0-\u024F]+)\s+(?:sehri|ilcesi)/i // Turkish suffixes
    ];

    /**
     * Parse message to identify if any tool should be called.
     * Returns the tool name if found, otherwise null.
     */
    public detectTool(message: string): string | null {
        if (!message) return null;

        const isWeatherQuery = this.weatherKeywords.some(keyword => message.toLowerCase().includes(keyword));
        if (isWeatherQuery) {
            return 'getCurrentWeather';
        }
        return null;
    }

    /**
     * Execute a specific tool by name.
     */
    public executeTool(toolName: string, message: string): ToolExecution {
        logger.debug('Executing tool', { toolName });

        if (toolName === 'getCurrentWeather') {
            const location = this.extractLocation(message);
            return this.mockWeatherTool(location);
        }

        throw new Error(`Tool ${toolName} not found`);
    }

    /**
     * Extract location from message for weather tool.
     */
    private extractLocation(message: string): string {
        let location = 'Istanbul'; // Default

        // Check explicit patterns
        for (const pattern of this.LOCATION_PATTERNS) {
            const match = message.match(pattern);
            if (match && match[1]) {
                return match[1];
            }
        }

        // Fallback heuristics
        if (this.weatherKeywords.some(k => message.toLowerCase().includes(k))) {
            const words = message.split(' ');
            const potentialLocation = words.find(w =>
                /^[A-Z]/.test(w) && // Capitalized
                !this.weatherKeywords.includes(w.toLowerCase()) // Not a keyword
            );
            if (potentialLocation) {
                location = potentialLocation.replace(/[^a-zA-Z\u00C0-\u024F]/g, '');
            }
        }

        return location;
    }

    private mockWeatherTool(location: string): ToolExecution {
        // Deterministic mock data based on location name length
        const tempBase = location.length * 2 + 10;
        const conditions = ['sunny', 'cloudy', 'rainy', 'partly cloudy'];
        const condition = conditions[location.length % conditions.length];

        return {
            toolName: 'getCurrentWeather',
            toolInput: { location },
            result: {
                location,
                temperature: tempBase,
                condition: condition,
                humidity: 50 + location.length,
            },
        };
    }
}
