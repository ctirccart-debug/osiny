import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { QueryType } from "@prisma/client";

export async function GET() {
  try {
    const preset = await prisma.mappingPreset.findFirst({
      where: {
        queryType: "MOBILE",
        isActive: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: preset?.mappingJson || {},
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json({
      success: false,
      message: "Failed to load mapping",
    });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const existing = await prisma.mappingPreset.findFirst({
      where: {
        queryType: QueryType.MOBILE,
        isActive: true,
      },
    });

    const payload = {
      queryType: QueryType.MOBILE,

      isActive: true,

      mappingJson: {
        nameField: body.nameField || "",

        phoneField: body.phoneField || "",

        altPhoneField: body.altPhoneField || "",

        addressField: body.addressField || "",

        operatorField: body.operatorField || "",

        fatherNameField:
          body.fatherNameField || "",

        idField: body.idField || "",

        emailField: body.emailField || "",
      },
    };

    let saved;

    if (existing) {
      saved = await prisma.mappingPreset.update({
        where: { id: existing.id },
        data: payload,
      });
    } else {
      saved = await prisma.mappingPreset.create({
        data: {
          ...payload,
          name: "Mobile Mapping",
          demoQuery: body.demoQuery || "",
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: saved?.mappingJson || {},
    });
  } catch (error) {
    console.error("[mapping_save_failed]", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to save mapping",
      },
      { status: 500 }
    );
  }
}
