import { describe, it, expect, beforeEach } from 'vitest';
import { ToolService } from '../../../src/services/tool.service.js';

describe('ToolService', () => {
    let toolService: ToolService;

    beforeEach(() => {
        toolService = new ToolService();
    });

    describe('detectTool', () => {
        it('should detect weather tool for weather keywords', () => {
            const keywords = ['weather', 'hava', 'temperature', 'sicaklik'];

            keywords.forEach(keyword => {
                const message = `What is the ${keyword} today?`;
                expect(toolService.detectTool(message)).toBe('getCurrentWeather');
            });
        });

        it('should return null for non-tool messages', () => {
            const message = 'Hello, how are you?';
            expect(toolService.detectTool(message)).toBeNull();
        });
    });

    describe('executeTool', () => {
        it('should execute getCurrentWeather tool', () => {
            const result = toolService.executeTool('getCurrentWeather', 'weather in London');

            expect(result.toolName).toBe('getCurrentWeather');
            expect(result.toolInput).toEqual({ location: 'London' });
            expect(result.result).toHaveProperty('temperature');
            expect(result.result).toHaveProperty('condition');
        });

        it('should extract location using regex (in/for/at)', () => {
            const messages = [
                'weather in Paris',
                'forecast for Berlin',
                'temperature at Tokyo',
                'Istanbul sehri hava',
            ];

            const locations = ['Paris', 'Berlin', 'Tokyo', 'Istanbul'];

            messages.forEach((msg, index) => {
                const result = toolService.executeTool('getCurrentWeather', msg);
                expect(result.toolInput).toEqual({ location: locations[index] });
            });
        });

        it('should execute default location (Istanbul) if no location found', () => {
            const result = toolService.executeTool('getCurrentWeather', 'how is the weather?');
            expect(result.toolInput).toEqual({ location: 'Istanbul' });
        });

        it('should throw error for unknown tool', () => {
            expect(() => {
                toolService.executeTool('unknownTool', 'some input');
            }).toThrow('Tool unknownTool not found');
        });
    });
});
