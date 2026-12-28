import { setupForm } from './admin-form.js';
import { readDataSource } from './config.js';
import { createService } from './create-service.js';
import { getFormView } from './form-state.js';
import { setupNavigation } from './navigation.js';
const url = new URL(location.href);
const service = createService(readDataSource(url), url.search);
setupNavigation(url);
setupForm(service, getFormView('#add-form'));
//# sourceMappingURL=create-page.js.map