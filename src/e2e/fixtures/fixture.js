const { test: base } = require('@playwright/test');
const { ApiBase } = require('../handler/apiBase');
const { ApiValidator } = require('../handler/apiValidator');

const test = base.extend({
    api: async ({ request }, use) => {
        const api = new ApiBase(request);
        use(api);
    },

    apiValidator: ({}, use) => {
        const apiValidator = new ApiValidator();
        use(apiValidator);
    },
});

module.exports = { test }