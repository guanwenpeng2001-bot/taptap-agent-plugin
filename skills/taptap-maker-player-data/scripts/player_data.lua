-- Portable examples. No global SDK access, persistence or automatic writes.
local M = {}

-- The returned cancel function expires only this call. Arm it in the host timer.
local function once(current, done)
    local closed = false
    return function(...)
        if closed then return end
        closed = true
        if not current() then return done("stale") end
        return done(...)
    end
end

-- Pass GetUserNickname as fetch. Keep the results in a session cache.
function M.lookup(fetch, ids, current, done)
    local finish = once(current, done)
    local unique, wanted = {}, {}
    for _, id in ipairs(ids) do
        local k = tostring(id)
        if (type(id) == "number" or type(id) == "string") and k ~= "" and not wanted[k] then
            unique[#unique+1], wanted[k] = id, true
        end
    end
    local function success(list)
        if type(list) ~= "table" then return finish("invalid") end
        local names = {}
        for _, item in ipairs(list) do
            if type(item) == "table" and item.userId ~= nil then
                local k = tostring(item.userId)
                if wanted[k] and type(item.nickname) == "string" and item.nickname:find("%S") then
                    names[k] = item.nickname
                end
            end
        end
        finish("ok", names)
    end
    if #unique == 0 then success({})
    elseif type(fetch) ~= "function" then finish("unavailable")
    else
        local ok, err = pcall(fetch, {
            userIds = unique, onSuccess = success,
            onError = function(code) finish("error", code) end
        })
        if not ok then finish("error") end
    end
    return function() finish("timeout") end
end

-- Read one ordinary clientCloud value. "missing" never authorizes a new save.
function M.readSave(cloud, key, validate, current, done)
    local finish = once(current, done)
    local function received(values, integers)
        if type(values) ~= "table" then return finish("invalid") end
        if type(integers) == "table" and integers[key] ~= nil then
            return finish("wrong_store")
        end
        if values[key] == nil then return finish("missing") end
        local ok, valid = pcall(validate, values[key])
        if not ok or valid ~= true then return finish("invalid") end
        finish("loaded", values[key])
    end
    local function timeout() finish("timeout") end
    local ok = pcall(function()
        cloud:Get(key, {
            ok = received, timeout = timeout,
            error = function(code) finish("error", code) end
        })
    end)
    if not ok then finish("error") end
    return timeout
end

-- Parse one raw client page. Offset counts received rows, including duplicates.
-- Validate the generation in the caller before publishing the returned rows.
function M.page(items, key, offset)
    if type(items) ~= "table" then return nil, "invalid_page" end
    local rows = {}
    for i, item in ipairs(items) do
        if type(item) ~= "table" or item.userId == nil or type(item.iscore) ~= "table" then
            return nil, "invalid_row"
        end
        local n = item.iscore[key]
        if type(n) ~= "number" or not math.tointeger(n) or n < -2147483647 or n > 2147483647 then
            return nil, "invalid_score"
        end
        rows[i] = {uid = item.userId, score = n, position = offset+i}
    end
    return rows, offset+#items
end

-- Request-level guard only. "eligible" still requires durable business checks.
function M.rewardVideo(host, current, done)
    local finish = once(current, done)
    local returned, fired, early = false, false, nil
    local function complete(result)
        if type(result) == "table" and result.success == true then
            finish("eligible")
        else
            finish("failed", type(result) == "table" and result.code or nil)
        end
    end
    local function callback(result)
        if fired then return end
        fired, early = true, result
        if returned then complete(result) end
    end
    local ok, accepted = pcall(function() return host:ShowRewardVideoAd(callback) end)
    returned = true
    if not ok or accepted ~= true then finish("rejected")
    elseif fired then complete(early) end
    return function() finish("timeout") end
end

return M
