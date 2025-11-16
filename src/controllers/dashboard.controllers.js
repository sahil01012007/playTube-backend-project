import mongoose from "mongoose"
import {Video} from "../models/video.models.js"
import {Subscription} from "../models/subscription.models.js"
import {Like} from "../models/likes.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const getChannelStats = asyncHandler(async (req, res) => {
    // TODO: Get the channel stats like total video views, total subscribers, total videos, total likes etc.
    
    const totalVideos = await Video.countDocuments({owner: new mongoose.Types.ObjectId(req.user?._id)})
    const totalSubscribers = await Subscription.countDocuments({channel: new mongoose.Types.ObjectId(req.user?._id)})

    const likeAgg  = await Like.aggregate(           // This aggregation will return an array with a single object, and that object will contain the key "totalLikes"
        [
            {
                $lookup: {
                    from: "videos",
                    localField: "video",
                    foreignField: "_id",
                    as: "videoOwner",
                    pipeline: [
                        {
                            $project: {
                                owner: 1
                            }
                        }
                    ]
                }
            },
            {
                $match: {
                    videoOwner: {
                        $elemMatch: { owner: new mongoose.Types.ObjectId(req.user._id) }
                    }
                }
            },
            {
                $count: "totalLikes"
            }
        ]
    )

    const totalLikes = likeAgg.length ? likeAgg[0].totalLikes : 0;

    const result = await Video.aggregate([
    {
        $match: {
            owner: new mongoose.Types.ObjectId(req.user?._id)
        }
    },
    {
        $group: {
            _id: null,
            totalViews: { $sum: "$views" }
        }
    }
    ]);

    const totalViews = result.length ? result[0].totalViews : 0;

    return res 
        .status(200)
        .json(new ApiResponse(200, {totalVideos, totalSubscribers, totalLikes, totalViews}, "Found total videos"))
})

const getChannelVideos = asyncHandler(async (req, res) => {
    // TODO: Get all the videos uploaded by the channel
    const videos = await Video.find({owner: req.user?._id}).sort({ createdAt: -1 })

    if (videos.length === 0) {
    throw new ApiError(404, "No videos found");
}

    return res 
        .status(200)
        .json(new ApiResponse(200, videos, "Found all videos"))
})

export {
    getChannelStats, 
    getChannelVideos
    }