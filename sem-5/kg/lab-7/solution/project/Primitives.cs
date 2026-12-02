using System;
using OpenTK;
using OpenTK.Graphics.OpenGL;

namespace project
{
    public static class Primitives
    {
        public static void DrawOctahedron(float size)
        {
            Vector3[] vertices = new Vector3[]
            {
                new Vector3(0, size, 0),
                new Vector3(0, -size, 0),
                new Vector3(size, 0, 0),
                new Vector3(0, 0, size),
                new Vector3(-size, 0, 0),
                new Vector3(0, 0, -size)
            };

            int[][] faces = new int[][]
            {
                new int[] { 0, 2, 3 }, new int[] { 0, 3, 4 },
                new int[] { 0, 4, 5 }, new int[] { 0, 5, 2 },
                new int[] { 1, 3, 2 }, new int[] { 1, 4, 3 },
                new int[] { 1, 5, 4 }, new int[] { 1, 2, 5 }
            };

            GL.Begin(PrimitiveType.Triangles);
            foreach (var face in faces)
            {
                Vector3 v0 = vertices[face[0]];
                Vector3 v1 = vertices[face[1]];
                Vector3 v2 = vertices[face[2]];

                Vector3 normal = Vector3.Cross(v1 - v0, v2 - v0).Normalized();
                GL.Normal3(normal);

                GL.Vertex3(v0);
                GL.Vertex3(v1);
                GL.Vertex3(v2);
            }
            GL.End();
        }

        public static void DrawCone(float radius, float height, int segments)
        {
            float halfH = height / 2.0f;

            GL.Begin(PrimitiveType.TriangleFan);
            GL.Normal3(0, -1, 0);
            GL.Vertex3(0, -halfH, 0);
            for (int i = 0; i <= segments; i++)
            {
                double angle = i * 2.0 * Math.PI / segments;
                float x = (float)(radius * Math.Cos(angle));
                float z = (float)(radius * Math.Sin(angle));
                GL.Vertex3(x, -halfH, z);
            }
            GL.End();

            GL.Begin(PrimitiveType.TriangleFan);
            GL.Vertex3(0, halfH, 0);
            for (int i = 0; i <= segments; i++)
            {
                double angle = i * 2.0 * Math.PI / segments;
                float x = (float)(radius * Math.Cos(angle));
                float z = (float)(radius * Math.Sin(angle));

                Vector3 sideVec = new Vector3(x, height, z);
                Vector3 normal = Vector3.Cross(sideVec, new Vector3(-z, 0, x)).Normalized();
                GL.Normal3(normal);

                GL.Vertex3(x, -halfH, z);
            }
            GL.End();
        }

        public static void DrawTorus(float mainRadius, float tubeRadius, int mainSegments, int tubeSegments)
        {
            for (int i = 0; i < mainSegments; i++)
            {
                double phi1 = i * 2.0 * Math.PI / mainSegments;
                double phi2 = (i + 1) * 2.0 * Math.PI / mainSegments;

                GL.Begin(PrimitiveType.QuadStrip);
                for (int j = 0; j <= tubeSegments; j++)
                {
                    double theta = j * 2.0 * Math.PI / tubeSegments;

                    float cosTheta = (float)Math.Cos(theta);
                    float sinTheta = (float)Math.Sin(theta);

                    float x1 = (float)((mainRadius + tubeRadius * cosTheta) * Math.Cos(phi1));
                    float y1 = tubeRadius * sinTheta;
                    float z1 = (float)((mainRadius + tubeRadius * cosTheta) * Math.Sin(phi1));

                    Vector3 n1 = new Vector3((float)(cosTheta * Math.Cos(phi1)), sinTheta, (float)(cosTheta * Math.Sin(phi1))).Normalized();
                    GL.Normal3(n1);
                    GL.Vertex3(x1, y1, z1);

                    float x2 = (float)((mainRadius + tubeRadius * cosTheta) * Math.Cos(phi2));
                    float y2 = tubeRadius * sinTheta;
                    float z2 = (float)((mainRadius + tubeRadius * cosTheta) * Math.Sin(phi2));

                    Vector3 n2 = new Vector3((float)(cosTheta * Math.Cos(phi2)), sinTheta, (float)(cosTheta * Math.Sin(phi2))).Normalized();
                    GL.Normal3(n2);
                    GL.Vertex3(x2, y2, z2);
                }
                GL.End();
            }
        }
    }
}