import { API_BASE_URL } from './config.js';
import { items } from './data.js';
import { createHttpService } from './http-service.js';
import { createMockService, readMockOptions } from './mock-service.js';
import { isExercise, parseList } from './parse.js';
import { withRetries } from './retry.js';
import { reviews } from './reviews-data.js';
// Кожна HTML-сторінка має свій масив. Між переходами передаємо його
// в межах вкладки. Явне перезавантаження відновлює початковий набір.
function createBrowserMock(search) {
    const options = readMockOptions(search);
    if (typeof window === 'undefined')
        return createMockService(options);
    const key = 'exercises-lab15:' + new URL('.', window.location.href).pathname;
    try {
        const navigation = performance.getEntriesByType('navigation')[0];
        if (navigation instanceof PerformanceNavigationTiming && navigation.type === 'reload') {
            sessionStorage.removeItem(key);
        }
        const snapshot = sessionStorage.getItem(key);
        const list = snapshot === null ? items : parseList(snapshot, isExercise, 'strict');
        return createMockService({
            ...options,
            onChange: (next) => sessionStorage.setItem(key, JSON.stringify(next)),
        }, { items: list, reviews });
    }
    catch {
        return createMockService(options);
    }
}
export function createService(source, search = '') {
    switch (source) {
        case 'api': return withRetries(createHttpService(API_BASE_URL));
        case 'mock': return withRetries(createBrowserMock(search));
    }
}
//# sourceMappingURL=create-service.js.map