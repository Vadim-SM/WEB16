import { setupForm } from './admin-form.js';
import { readDataSource } from './config.js';
import { createService } from './create-service.js';
import { getFormView } from './form-state.js';
import { setupNavigation } from './navigation.js';
const url = new URL(location.href);
const service = createService(readDataSource(url), url.search);
setupNavigation(url);
setupForm(service, getFormView('#edit-form'), url.searchParams.get('id') ?? '');
//# sourceMappingURL=edit-page.js.map