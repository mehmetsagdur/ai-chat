import pino from 'pino';
import { configService } from '../config/index.js';

/**
 * Logger - Singleton Pattern
 * Structured logging with Pino.
 */
class LoggerService {
    private static instance: LoggerService;
    private logger: pino.Logger;

    private constructor() {
        const isDev = configService.get('nodeEnv') === 'development';

        this.logger = pino({
            level: isDev ? 'debug' : 'info',
            transport: isDev
                ? {
                    target: 'pino-pretty',
                    options: {
                        colorize: true,
                        translateTime: 'SYS:standard',
                        ignore: 'pid,hostname',
                    },
                }
                : undefined,
            base: {
                env: configService.get('nodeEnv'),
            },
        });
    }

    public static getInstance(): LoggerService {
        if (!LoggerService.instance) {
            LoggerService.instance = new LoggerService();
        }
        return LoggerService.instance;
    }

    public getLogger(): pino.Logger {
        return this.logger;
    }

    public info(msg: string, obj?: object): void {
        if (obj) {
            this.logger.info(obj, msg);
        } else {
            this.logger.info(msg);
        }
    }

    public error(msg: string, obj?: object): void {
        if (obj) {
            this.logger.error(obj, msg);
        } else {
            this.logger.error(msg);
        }
    }

    public warn(msg: string, obj?: object): void {
        if (obj) {
            this.logger.warn(obj, msg);
        } else {
            this.logger.warn(msg);
        }
    }

    public debug(msg: string, obj?: object): void {
        if (obj) {
            this.logger.debug(obj, msg);
        } else {
            this.logger.debug(msg);
        }
    }

    public child(bindings: pino.Bindings): pino.Logger {
        return this.logger.child(bindings);
    }
}

export const loggerService = LoggerService.getInstance();
export const logger = loggerService;

