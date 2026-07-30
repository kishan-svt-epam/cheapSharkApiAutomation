const { test } = require('../fixtures/fixture');
const { API_TYPE } = require('../constants/apiType');
const { API_ENDPOINTS } = require('../constants/apiEndpoints');
const { API_STATUS } = require('../constants/apiStatus');
const data = require('../testData/dealsData.json');
const dealsSchema = require('../testData/apiSchema/dealsSchema.json');

test.describe('verify deals api test', () => {

    test('validate api status for list of deals', async ({ api, apiValidator }) => {
        await api.assignQueryParams(data.validQueryParam);
        const response = await api.makeApiRequest(API_ENDPOINTS.GET_DEALS, API_TYPE.GET);
        await apiValidator.validateResponseStatus(response, API_STATUS.OK);
    });

    test('validate api schema for list of deals', async ({ api, apiValidator }) => {
        await api.assignQueryParams(data.validQueryParam);
        const response = await api.makeApiRequest(API_ENDPOINTS.GET_DEALS, API_TYPE.GET);
        await Promise.all([
            apiValidator.validateNonEmptyArray(response),
            apiValidator.validateApiSchema(dealsSchema, response),
            apiValidator.validateResponseStatus(response, API_STATUS.OK),
        ]);
    });

    test('validate non empty response', async ({ api, apiValidator }) => {
        await api.assignQueryParams(data.validQueryParam);
        const response = await api.makeApiRequest(API_ENDPOINTS.GET_DEALS, API_TYPE.GET);
        await apiValidator.validateResponseStatus(response, API_STATUS.OK);
        await apiValidator.validateNonEmptyArray(response);
    });
    
    test('validate bad request for invalid page size', async ({ api, apiValidator }) => {
        await api.assignQueryParams(data.invalidPageSizeParam);
        const response = await api.makeApiRequest(API_ENDPOINTS.GET_DEALS, API_TYPE.GET);
        await apiValidator.validateResponseStatus(response, API_STATUS.BAD_REQUEST);
    });

    test('validate empty response for invalid page number', async ({ api, apiValidator }) => {
        await api.assignQueryParams(data.invalidPageNumberParam);
        const response = await api.makeApiRequest(API_ENDPOINTS.GET_DEALS, API_TYPE.GET);
        await Promise.all([
            apiValidator.validateEmptyArray(response),
            apiValidator.validateResponseStatus(response, API_STATUS.OK),
        ]);
    });

    test('request list of deals promise chaining', ({ api, apiValidator }) => {
        return api.assignQueryParams(data.validQueryParam)
            .then(() => api.makeApiRequest(API_ENDPOINTS.GET_DEALS, API_TYPE.GET))
            .then((response) => apiValidator.validateResponseStatus(response, API_STATUS.OK))
            .catch(error => {
                logger.error(`Error while triggering endpoint ${error.message}`);
                throw error;
            });
    });
});