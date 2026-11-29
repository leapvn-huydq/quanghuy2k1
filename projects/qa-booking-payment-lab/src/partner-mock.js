'use strict';
const {ApiError}=require('./domain');
async function partnerResponse(scenario='success',data){
 if(scenario==='timeout'){await new Promise(r=>setTimeout(r,30));throw new ApiError(504,'partner_timeout');}
 if(scenario==='unavailable')throw new ApiError(503,'partner_unavailable');
 if(scenario==='invalid')throw new ApiError(502,'invalid_partner_response');
 if(scenario!=='success')throw new ApiError(400,'unsupported_mock_scenario');
 return data;
}
module.exports={partnerResponse};
