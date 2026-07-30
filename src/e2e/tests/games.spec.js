const { test } = require('../fixtures/fixture');
const { API_TYPE } = require('../constants/apiType');
const { API_ENDPOINTS } = require('../constants/apiEndpoints');
const { API_STATUS } = require('../constants/apiStatus');
const data = require('../testData/gamesData.json');
const dealsSchema = require('../testData/apiSchema/gamesSchema.json');

test.describe('verify games API test', () => {

    test('validate api status for list of games', async ({ api, apiValidator }) => {
        await api.assignQueryParams(data.validQueryParam);
        const response = await api.makeApiRequest(API_ENDPOINTS.GET_GAMES, API_TYPE.GET);
        await apiValidator.validateResponseStatus(response, API_STATUS.OK);
    });

    test('validate api schema for list of deals', async ({ api, apiValidator }) => {
        await api.assignQueryParams(data.validQueryParam);
        const response = await api.makeApiRequest(API_ENDPOINTS.GET_GAMES, API_TYPE.GET);
        await Promise.all([
            apiValidator.validateNonEmptyArray(response),
            apiValidator.validateApiSchema(dealsSchema, response),
            apiValidator.validateResponseStatus(response, API_STATUS.OK),
        ]);
    });

});