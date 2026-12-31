-- Run from the skill root with Lua 5.4. Synthetic data only.
local M = require("scripts.player_data")
local count = 0
local function eq(actual, expected)
    assert(actual == expected, tostring(actual) .. " ~= " .. tostring(expected))
    count = count + 1
end
local function probe()
    local p = {calls=0, active=true}
    function p.current() return p.active end
    function p.done(status, value)
        p.calls, p.status, p.value = p.calls+1, status, value
    end
    return p
end

local rows, nextOffset = M.page({{userId=1,iscore={points=0}},
    {userId=2,iscore={points=8}}}, "points", 5)
eq(rows[1].position,6)
eq(rows[1].score,0)
eq(nextOffset,7)
for _, value in ipairs({1.5, 2147483648, "100", false}) do
    local _, err = M.page({{userId=1,iscore={points=value}}}, "points", 0)
    eq(err, "invalid_score")
end
local p, req = probe(), nil
local expire = M.lookup(function(r) req=r end, {1,"1",2,3}, p.current, p.done)
eq(#req.userIds,3)
req.onSuccess({{userId=2,nickname="B"}, {userId="1",nickname="A"},
    {userId=3,nickname=""}, {userId=4,nickname="outside"}})
req.onError(-1)
expire()
eq(p.calls,1)
eq(p.value["1"],"A")
eq(p.value["2"],"B")
eq(p.value["3"],nil)
eq(p.value["4"],nil)
p = probe()
M.lookup(function(r) req=r end, {1}, p.current, p.done)
p.active=false
req.onSuccess({{userId=1,nickname="late"}})
eq(p.status,"stale")
p=probe()
M.lookup(nil,{1},p.current,p.done)
eq(p.status,"unavailable")

local function read(reply, want)
    local r = probe()
    local cloud = {Get=function(_,key,cb) reply(cb) end}
    local cancel = M.readSave(cloud, "body", function(v) return v.rev == 2 end, r.current, r.done)
    cancel()
    eq(r.status,want)
    eq(r.calls,1)
end
read(function(cb) cb.ok({body={rev=2}},{}) end,"loaded")
read(function(cb) cb.ok({},{}) end,"missing")
read(function(cb) cb.ok({}, {body=0}) end,"wrong_store")
read(function(cb) cb.ok(nil) end,"invalid")
read(function(cb) cb.ok({body="bad"}) end,"invalid")
read(function(cb) cb.error(-429) end,"error")
read(function(cb) cb.timeout() cb.ok({body={rev=2}}) end,"timeout")
read(function() end,"timeout")

local success = {success=true}
local function video(show,want,after)
    local r, cb = probe(), nil
    local host = {ShowRewardVideoAd=function(_,f) cb=f return show(f) end}
    local timeout = M.rewardVideo(host,r.current,r.done)
    if after then after(r,cb,timeout) end
    cb(success)
    timeout()
    eq(r.status,want)
    eq(r.calls,1)
end
video(function(f) f(success) return true end,"eligible")
video(function(f) f(success) return false end,"rejected")
video(function(f) f({success=false}) return false end,"rejected")
video(function() error("not available") end,"rejected")
local function accepted() return true end
video(accepted,"failed",function(_,cb) cb({success=false,code=0}) end)
video(accepted,"failed",function(_,cb) cb(nil) end)
video(accepted,"stale",function(r) r.active=false end)
video(accepted,"timeout",function(_,_,timeout) timeout() end)
video(accepted,"eligible",function(r,cb) eq(r.calls,0) cb(success) cb(success) end)
print("PASS: " .. count .. " assertions")
