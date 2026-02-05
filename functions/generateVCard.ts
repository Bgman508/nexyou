import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

// Deno doesn't have a built-in vCard library, so we construct it manually.
const createVCard = (data) => {
    let vCard = 'BEGIN:VCARD\n';
    vCard += 'VERSION:3.0\n';
    
    // Name
    vCard += `FN:${data.fullName}\n`;
    vCard += `N:${data.lastName};${data.firstName};;;\n`;

    // Email
    if (data.email) {
        vCard += `EMAIL;type=INTERNET;type=WORK;type=pref:${data.email}\n`;
    }

    // Phone
    if (data.phone) {
        vCard += `TEL;type=CELL;type=VOICE;type=pref:${data.phone}\n`;
    }

    // Company & Title
    if (data.company) {
        vCard += `ORG:${data.company}\n`;
    }
    if (data.title) {
        vCard += `TITLE:${data.title}\n`;
    }

    // Website / Nexyou Profile
    if (data.website) {
        vCard += `URL;type=WORK:${data.website}\n`;
    }

    // Social Links (LinkedIn, Twitter)
    if (data.linkedin) {
        vCard += `X-SOCIALPROFILE;type=linkedin:${data.linkedin}\n`;
    }
    if (data.twitter) {
        vCard += `X-SOCIALPROFILE;type=twitter:https://twitter.com/${data.twitter.replace('@', '')}\n`;
    }
    
    // Photo
    if (data.avatarUrl) {
        vCard += `PHOTO;MEDIATYPE=image/jpeg:${data.avatarUrl}\n`;
    }

    vCard += 'END:VCARD\n';
    return vCard;
};

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { handleId, profileId } = await req.json();

        if (!handleId || !profileId) {
            return Response.json({ error: 'handleId and profileId are required' }, { status: 400 });
        }
        
        // First, get handle using public read access (no auth needed for public profiles)
        const handle = await base44.asServiceRole.entities.Handle.get(handleId);
        
        if (!handle) {
            return Response.json({ error: 'Handle not found' }, { status: 404 });
        }

        // Check if the profile is public - if not, require authentication
        if (!handle.is_public) {
            const user = await base44.auth.me();
            if (!user) {
                return Response.json({ error: 'Private profile requires authentication' }, { status: 401 });
            }
            // Check if user owns this handle
            if (handle.owner_email !== user.email) {
                return Response.json({ error: 'Access denied to private profile' }, { status: 403 });
            }
        }
        
        const owner = await base44.asServiceRole.entities.User.filter({ 
            email: {'$eq': handle.owner_email }
        });
        
        if (!owner.length) {
            return Response.json({ error: 'Handle owner not found' }, { status: 404 });
        }
        
        const profile = handle.profiles?.find(p => p.id === profileId);
        if (!profile) {
            return Response.json({ error: 'Profile not found' }, { status: 404 });
        }

        const emailRoute = profile.routes?.find(r => r.type === 'email');
        const phoneRoute = profile.routes?.find(r => r.type === 'phone');
        const linkedinRoute = profile.routes?.find(r => r.type === 'linkedin');
        const twitterRoute = profile.routes?.find(r => r.type === 'twitter');
        const urlRoute = profile.routes?.find(r => r.type === 'url');
        
        const [firstName, ...lastNameParts] = owner[0].full_name.split(' ');
        
        const vCardData = {
            firstName: firstName,
            lastName: lastNameParts.join(' '),
            fullName: owner[0].full_name,
            email: emailRoute?.value || owner[0].email,
            phone: phoneRoute?.value,
            company: profile.name === 'Work' ? 'N/A' : profile.name, // Simple logic
            title: profile.routes?.find(r => r.label?.toLowerCase() === 'title')?.value,
            website: urlRoute?.value || `https://nexyou.link/@${handle.handle}`,
            linkedin: linkedinRoute?.value,
            twitter: twitterRoute?.value,
            avatarUrl: handle.avatar_url
        };
        
        const vCardString = createVCard(vCardData);
        
        return new Response(vCardString, {
            status: 200,
            headers: {
                'Content-Type': 'text/vcard; charset=utf-8',
                'Content-Disposition': `attachment; filename="${handle.handle}_${profile.name}.vcf"`
            }
        });

    } catch (error) {
        console.error('vCard Generation Error:', error);
        return Response.json({ error: 'Failed to generate vCard' }, { status: 500 });
    }
});